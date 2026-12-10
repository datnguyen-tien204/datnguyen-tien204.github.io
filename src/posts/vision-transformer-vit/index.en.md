---
title: "Vision Transformer — From Paper to Code with PyTorch"
date: "2024-07-15"
category: "Deep Learning"
tags: ["ViT", "Vision Transformer", "Attention", "PyTorch", "Image Classification"]
readTime: "18 min read"
excerpt: "Build a Vision Transformer (ViT) from scratch in PyTorch, from Patch Embedding and Multi-Head Self-Attention to the MLP Block, following the 4 equations in the original paper."
coverImage: "images/vit_architecture.png"
featured: false
---

## Origins of the Vision Transformer

The Transformer revolutionized NLP after its introduction in "Attention Is All You Need" (Vaswani et al., 2017). The architecture was successfully applied to computer vision in **"AN IMAGE IS WORTH 16X16 WORDS: TRANSFORMERS FOR IMAGE RECOGNITION AT SCALE"** (Dosovitskiy et al., 2020 — [arXiv:2010.11929](https://arxiv.org/abs/2010.11929)).

![Vision Transformer architecture](images/vit_architecture.png)

ViT replaces CNN-based feature extraction with a sequence of small image **patches**. It treats each patch as a "word" (token) and feeds the sequence to a Transformer Encoder to learn relationships between patches.

## 1. Setup

### Installing PyTorch

```python
# PyTorch 2.0
pip install torch torchvision
```

### Dataset

This article uses an animal classification dataset from Roboflow with more than **5,500 images** across **90 classes**. The images are resized to **224×224**, the standard resolution in the original ViT paper.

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
# Hardware constraints require batch_size=32 versus 4096 in the paper
train_dataloader, test_dataloader, class_names = create_dataloaders(
    train_dir=train_dir,
    test_dir=test_dir,
    transform=manual_transform,
    batch_size=32
)
```

## 2. Overview of the ViT Architecture

The original paper describes ViT using **4 equations**.

**Equation 1** — Patch & Position Embeddings

$$\mathbf{z}_0 = [\mathbf{x}_{class};\, \mathbf{x}_p^1\mathbf{E};\, \mathbf{x}_p^2\mathbf{E};\, \ldots;\, \mathbf{x}_p^N\mathbf{E}] + \mathbf{E}_{pos}$$

$$\mathbf{E} \in \mathbb{R}^{(P^2 \cdot C) \times D},\quad \mathbf{E}_{pos} \in \mathbb{R}^{(N+1) \times D}$$

**Equation 2** — Multi-Head Self-Attention Block

$$\mathbf{z}'_\ell = \text{MSA}(\text{LN}(\mathbf{z}_{\ell-1})) + \mathbf{z}_{\ell-1}, \quad \ell = 1 \ldots L$$

**Equation 3** — MLP Block

$$\mathbf{z}_\ell = \text{MLP}(\text{LN}(\mathbf{z}'_\ell)) + \mathbf{z}'_\ell, \quad \ell = 1 \ldots L$$

**Equation 4** — Classification Head

$$y = \text{LN}(\mathbf{z}_L^0)$$

### ViT Variants

| Model | Layers (L) | Hidden Size D | MLP Size | Heads | Params |
|---|---|---|---|---|---|
| ViT-Base | 12 | 768 | 3072 | 12 | 86M |
| ViT-Large | 24 | 1024 | 4096 | 16 | 307M |
| ViT-Huge | 32 | 1280 | 5120 | 16 | 632M |

## 3. PatchEmbedding — Equation 1

### Calculating the Number of Patches

```python
height = 224
width = 224
color_channels = 3
patch_size = 16

number_of_patches = int((height * width) / patch_size**2)
# number_of_patches = 196
```

A 224×224 image divided into 16×16 patches yields $N = \frac{224 \times 224}{16^2} = 196$ patches.

### PatchEmbedding Layer

Use `nn.Conv2d` with `kernel_size=patch_size` and `stride=patch_size` to extract and linearly project patches in a single operation.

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

Prepend the special `[CLS]` token to the sequence of patch embeddings. The final-layer output for this token is used for classification.

```python
class_token = nn.Parameter(
    torch.ones(batch_size, 1, embedding_dimension),
    requires_grad=True
)
```

### Position Embedding

The Transformer has no inherent notion of order. Adding position embeddings tells the model where each patch appears in the image.

```python
position_embedding = nn.Parameter(
    torch.ones(1, number_of_patches + 1, embedding_dimension),
    requires_grad=True
)
```

## 4. MultiheadSelfAttentionBlock — Equation 2

Multi-Head Self-Attention lets the model attend to multiple image locations simultaneously.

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

The residual connection (`+ z_{l-1}`) is applied in `TransformerEncoderBlock`.

## 5. MLPBlock — Equation 3

The MLP block consists of 2 linear layers with a **GELU** activation and dropout.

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

GELU is smoother than ReLU near 0, which helps gradients propagate through deep networks.

## 6. TransformerEncoderBlock

The encoder block combines the MSA and MLP blocks with residual connections.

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
        x = self.msa_block(x) + x   # Equation 2: residual
        x = self.mlp_block(x) + x   # Equation 3: residual
        return x
```

## 7. ViT — The Complete Model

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
        # Classification head (Equation 4)
        self.classifier = nn.Sequential(
            nn.LayerNorm(normalized_shape=embedding_dim),
            nn.Linear(in_features=embedding_dim, out_features=num_classes)
        )

    def forward(self, x):
        batch_size = x.shape[0]

        # Expand the class token across the batch
        class_token = self.class_embedding.expand(batch_size, -1, -1)

        # Patch embedding
        x = self.patch_embedding(x)

        # Prepend class token
        x = torch.cat((class_token, x), dim=1)

        # Add position embeddings and apply dropout
        x = self.position_embedding + x
        x = self.embedding_dropout(x)

        # Transformer encoder
        x = self.transformer_encoder(x)

        # Classify using the class token (index 0)
        x = self.classifier(x[:, 0])
        return x
```

## 8. Training

### Optimizer

The original ViT paper uses Adam with weight decay.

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

### Saving the Model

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

## 9. Results and Analysis

ViT-Base (86M parameters) was trained for ~10 epochs on a dataset of 5,500 images.

The table compares this implementation with the original paper.

| Parameter | ViT Paper | Implementation |
|---|---|---|
| Training Images | 1.3M – 303M | 5,500+ |
| Epochs | 7 – 300 | 10 |
| Batch size | 4,096 | 32 |
| LR Scheduling | Yes | No |
| Gradient Clipping | Yes | No |

Limited data and compute constrained the results, consistent with the original paper’s observation that “ViT underperforms ResNet when trained on ImageNet-1K, but outperforms it when pretrained on JFT-300M.”

## Resources

- **Paper**: [An Image is Worth 16x16 Words — arXiv:2010.11929](https://arxiv.org/abs/2010.11929)
- **GitHub**: [google-research/vision_transformer](https://github.com/google-research/vision_transformer)
- **Original Post (Viblo)**: [From Vision Transformer Paper to Code](https://viblo.asia/p/from-vision-transformer-paper-to-code-PAoJekjkV1j)
