---
title: "Vision Transformer — Từ Paper đến Code với PyTorch"
date: "2024-07-15"
category: "Deep Learning"
tags: ["ViT", "Vision Transformer", "Attention", "PyTorch", "Image Classification"]
readTime: "18 phút đọc"
excerpt: "Cùng xây dựng Vision Transformer (ViT) từ đầu với PyTorch — từ Patch Embedding, Multi-Head Self-Attention đến MLP Block — theo sát 4 công thức trong paper gốc."
coverImage: "images/vit_architecture.png"
featured: false
---

## Nguồn gốc của Vision Transformer

Transformer, kiến trúc đã cách mạng hóa NLP qua bài báo "Attention Is All You Need" (Vaswani et al., 2017), được áp dụng thành công vào thị giác máy tính qua bài báo **"AN IMAGE IS WORTH 16X16 WORDS: TRANSFORMERS FOR IMAGE RECOGNITION AT SCALE"** (Dosovitskiy et al., 2020 — [arXiv:2010.11929](https://arxiv.org/abs/2010.11929)).

![Kiến trúc Vision Transformer](images/vit_architecture.png)

Ý tưởng cốt lõi: thay vì dùng CNN để trích xuất đặc trưng ảnh, ViT chia ảnh thành các **patch** nhỏ, coi mỗi patch như một "từ" (token), sau đó đưa vào Transformer Encoder để học mối quan hệ giữa các patch.

## 1. Chuẩn bị

### Cài đặt PyTorch

```python
# PyTorch 2.0
pip install torch torchvision
```

### Dataset

Bài viết này sử dụng dataset phân loại động vật từ Roboflow với hơn **5,500 ảnh** thuộc **90 lớp**. Ảnh được resize về kích thước **224×224** — resolution tiêu chuẩn theo paper ViT gốc.

```python
IMG_SIZE = 224
from torchvision.transforms import transforms

manual_transform = transforms.Compose([
    transforms.Resize(size=(IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor()
])
```

### DataLoader

```python
# batch_size=32 thay vì 4096 như trong paper do giới hạn phần cứng
train_dataloader, test_dataloader, class_names = create_dataloaders(
    train_dir=train_dir,
    test_dir=test_dir,
    transform=manual_transform,
    batch_size=32
)
```

## 2. Tổng quan kiến trúc ViT

ViT được mô tả qua **4 công thức** trong paper:

**Công thức 1** — Patch & Position Embeddings:

$$\mathbf{z}_0 = [\mathbf{x}_{class};\, \mathbf{x}_p^1\mathbf{E};\, \mathbf{x}_p^2\mathbf{E};\, \ldots;\, \mathbf{x}_p^N\mathbf{E}] + \mathbf{E}_{pos}$$

$$\mathbf{E} \in \mathbb{R}^{(P^2 \cdot C) \times D},\quad \mathbf{E}_{pos} \in \mathbb{R}^{(N+1) \times D}$$

**Công thức 2** — Multi-Head Self-Attention Block:

$$\mathbf{z}'_\ell = \text{MSA}(\text{LN}(\mathbf{z}_{\ell-1})) + \mathbf{z}_{\ell-1}, \quad \ell = 1 \ldots L$$

**Công thức 3** — MLP Block:

$$\mathbf{z}_\ell = \text{MLP}(\text{LN}(\mathbf{z}'_\ell)) + \mathbf{z}'_\ell, \quad \ell = 1 \ldots L$$

**Công thức 4** — Classification Head:

$$y = \text{LN}(\mathbf{z}_L^0)$$

### Các biến thể ViT

| Model | Layers (L) | Hidden Size D | MLP Size | Heads | Params |
|---|---|---|---|---|---|
| ViT-Base | 12 | 768 | 3072 | 12 | 86M |
| ViT-Large | 24 | 1024 | 4096 | 16 | 307M |
| ViT-Huge | 32 | 1280 | 5120 | 16 | 632M |

## 3. PatchEmbedding — Công thức 1

### Tính số lượng patch

```python
height = 224
width = 224
color_channels = 3
patch_size = 16

number_of_patches = int((height * width) / patch_size**2)
# number_of_patches = 196
```

Với ảnh 224×224 và patch 16×16: $N = \frac{224 \times 224}{16^2} = 196$ patches.

### PatchEmbedding Layer

Sử dụng `nn.Conv2d` với `kernel_size=patch_size` và `stride=patch_size` để thực hiện patch extraction và linear projection đồng thời:

```python
class PatchEmbedding(nn.Module):
    def __init__(self, in_channel: int = 3,
                 patch_size: int = 16,
                 embedding_dim: int = 768):
        super().__init__()
        self.patcher = nn.Conv2d(
            in_channels=in_channel,
            out_channels=embedding_dim,
            kernel_size=patch_size,
            stride=patch_size,
            padding=0
        )
        self.flatten = nn.Flatten(start_dim=2, end_dim=3)

    def forward(self, x):
        image_resolution = x.shape[-1]
        assert image_resolution % patch_size == 0, \
            "Image size must be divisible by patch size"
        x_patched = self.patcher(x)
        x_flattened = self.flatten(x_patched)
        return x_flattened.permute(0, 2, 1)  # [B, N, D]
```

### Class Token

Token đặc biệt `[CLS]` được prepend vào chuỗi patch embeddings. Output của token này tại lớp cuối được dùng để phân loại:

```python
class_token = nn.Parameter(
    torch.ones(batch_size, 1, embedding_dimension),
    requires_grad=True
)
```

### Position Embedding

Vì Transformer không có khái niệm thứ tự, ta cộng thêm position embedding để mô hình biết vị trí của từng patch:

```python
position_embedding = nn.Parameter(
    torch.ones(1, number_of_patches + 1, embedding_dimension),
    requires_grad=True
)
```

## 4. MultiheadSelfAttentionBlock — Công thức 2

Multi-Head Self-Attention cho phép mô hình "chú ý" đến nhiều vị trí khác nhau trong ảnh đồng thời:

```python
class MultiheadSelfAttentionBlock(nn.Module):
    def __init__(self, embedding_dim: int = 768,
                 num_head: int = 12,
                 attn_dropout: float = 0):
        super().__init__()
        self.layer_norm = nn.LayerNorm(normalized_shape=embedding_dim)
        self.multihead_attn = nn.MultiheadAttention(
            embed_dim=embedding_dim,
            num_heads=num_head,
            dropout=attn_dropout,
            batch_first=True
        )

    def forward(self, x):
        x = self.layer_norm(x)
        attn_output, _ = self.multihead_attn(
            query=x, key=x, value=x,
            need_weights=False
        )
        return attn_output
```

Lưu ý: residual connection (`+ z_{l-1}`) được thực hiện ở `TransformerEncoderBlock`, không phải trong block này.

## 5. MLPBlock — Công thức 3

MLP block gồm 2 lớp Linear với hàm kích hoạt **GELU** và Dropout:

```python
class MLPBlock(nn.Module):
    def __init__(self, embedding_dim: int = 768,
                 mlp_size: int = 3072,
                 drop_out: float = 0.1):
        super().__init__()
        self.layer_norm = nn.LayerNorm(normalized_shape=embedding_dim)
        self.mlp = nn.Sequential(
            nn.Linear(in_features=embedding_dim, out_features=mlp_size),
            nn.GELU(),
            nn.Dropout(p=drop_out),
            nn.Linear(in_features=mlp_size, out_features=embedding_dim),
            nn.Dropout(p=drop_out)
        )

    def forward(self, x):
        x = self.layer_norm(x)
        x = self.mlp(x)
        return x
```

Tại sao GELU thay vì ReLU? GELU smooth hơn ở vùng gần 0, giúp gradient lan truyền tốt hơn trong các mạng sâu.

## 6. TransformerEncoderBlock

Kết hợp MSA và MLP block với residual connections:

```python
class TransformerEncoderBlock(nn.Module):
    def __init__(self, embedding_dim: int = 768,
                 num_heads: int = 12,
                 mlp_size: int = 3072,
                 mlp_dropout: float = 0.1,
                 attn_dropout: float = 0):
        super().__init__()
        self.msa_block = MultiheadSelfAttentionBlock(
            embedding_dim=embedding_dim,
            num_head=num_heads,
            attn_dropout=attn_dropout
        )
        self.mlp_block = MLPBlock(
            embedding_dim=embedding_dim,
            mlp_size=mlp_size,
            drop_out=mlp_dropout
        )

    def forward(self, x):
        x = self.msa_block(x) + x   # Công thức 2: residual
        x = self.mlp_block(x) + x   # Công thức 3: residual
        return x
```

## 7. ViT — Mô hình hoàn chỉnh

```python
class ViT(nn.Module):
    def __init__(self,
                 img_size: int = 224,
                 in_channels: int = 3,
                 patch_size: int = 16,
                 num_transformer_layers: int = 12,
                 embedding_dim: int = 768,
                 mlp_size: int = 3072,
                 num_heads: int = 12,
                 attn_dropout: float = 0,
                 mlp_dropout: float = 0.1,
                 embedding_dropout: float = 0.1,
                 num_classes: int = 1000):
        super().__init__()
        assert img_size % patch_size == 0, \
            "Image size must be divisible by patch size"

        self.num_patches = (img_size * img_size) // (patch_size * patch_size)

        # Learnable class token
        self.class_embedding = nn.Parameter(
            data=torch.randn(1, 1, embedding_dim),
            requires_grad=True
        )
        # Learnable position embedding
        self.position_embedding = nn.Parameter(
            data=torch.randn(1, self.num_patches + 1, embedding_dim),
            requires_grad=True
        )
        self.embedding_dropout = nn.Dropout(p=embedding_dropout)
        self.patch_embedding = PatchEmbedding(
            in_channel=in_channels,
            patch_size=patch_size,
            embedding_dim=embedding_dim
        )
        self.transformer_encoder = nn.Sequential(
            *[TransformerEncoderBlock(
                embedding_dim=embedding_dim,
                num_heads=num_heads,
                mlp_size=mlp_size,
                mlp_dropout=mlp_dropout
            ) for _ in range(num_transformer_layers)]
        )
        # Classification head (Công thức 4)
        self.classifier = nn.Sequential(
            nn.LayerNorm(normalized_shape=embedding_dim),
            nn.Linear(in_features=embedding_dim, out_features=num_classes)
        )

    def forward(self, x):
        batch_size = x.shape[0]

        # Expand class token cho toàn batch
        class_token = self.class_embedding.expand(batch_size, -1, -1)

        # Patch embedding
        x = self.patch_embedding(x)

        # Prepend class token
        x = torch.cat((class_token, x), dim=1)

        # Cộng position embedding và dropout
        x = self.position_embedding + x
        x = self.embedding_dropout(x)

        # Transformer encoder
        x = self.transformer_encoder(x)

        # Classification từ class token (index 0)
        x = self.classifier(x[:, 0])
        return x
```

## 8. Huấn luyện

### Optimizer

Paper ViT gốc dùng Adam với weight decay:

```python
optimizer = torch.optim.Adam(
    params=vit.parameters(),
    lr=3e-3,
    betas=(0.9, 0.999),
    weight_decay=0.3
)
loss_fn = torch.nn.CrossEntropyLoss()
```

### Early Stopping

```python
class EarlyStopping:
    def __init__(self, patience=5, min_delta=0):
        self.patience = patience
        self.min_delta = min_delta
        self.counter = 0
        self.best_loss = None

    def __call__(self, val_loss):
        if self.best_loss is None:
            self.best_loss = val_loss
        elif val_loss > self.best_loss - self.min_delta:
            self.counter += 1
            if self.counter >= self.patience:
                return True  # Stop training
        else:
            self.best_loss = val_loss
            self.counter = 0
        return False
```

### Lưu model

```python
def save_model(model: torch.nn.Module,
               target_dir: str,
               model_name: str):
    target_dir_path = Path(target_dir)
    target_dir_path.mkdir(parents=True, exist_ok=True)
    assert model_name.endswith(".pth") or model_name.endswith(".pt")
    model_save_path = target_dir_path / model_name
    torch.save(obj=model.state_dict(), f=model_save_path)
```

## 9. Kết quả và Phân tích

ViT-Base (86M parameters) được huấn luyện ~10 epochs trên dataset 5,500 ảnh.

So sánh với paper gốc:

| Tham số | Paper ViT | Implementation |
|---|---|---|
| Số ảnh training | 1.3M – 303M | 5,500+ |
| Epochs | 7 – 300 | 10 |
| Batch size | 4,096 | 32 |
| LR Scheduling | Có | Không |
| Gradient Clipping | Có | Không |

Kết quả chưa tối ưu do giới hạn dữ liệu và tài nguyên tính toán — điều này hoàn toàn phù hợp với ghi chú trong paper gốc: "ViT hoạt động kém hơn ResNet khi training trên ImageNet-1K, nhưng vượt trội khi pre-train trên JFT-300M."

## Tài nguyên

- **Paper**: [An Image is Worth 16x16 Words — arXiv:2010.11929](https://arxiv.org/abs/2010.11929)
- **GitHub**: [google-research/vision_transformer](https://github.com/google-research/vision_transformer)
- **Bài gốc (Viblo)**: [From Vision Transformer Paper to Code](https://viblo.asia/p/from-vision-transformer-paper-to-code-PAoJekjkV1j)
