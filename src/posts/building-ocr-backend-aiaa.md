---
title: "Building a Production OCR Backend: Lessons from AI Academy Vietnam"
date: "2026-01-10"
category: Engineering
tags: ["OCR", "Backend", "Python", "vLLM", "Docker"]
readTime: "7 min read"
featured: false
excerpt: "What I learned building InvoiceOCR and CaptchaOCR at AI Academy — fine-tuning DeepseekOCR, optimizing inference with vLLM, and the pipeline mistakes that cost us a week."
coverImage: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800&q=80"
---

# Building a Production OCR Backend: Lessons from AI Academy Vietnam

In November 2025, I joined AI Academy Vietnam as an AI Engineer working on document intelligence. The core task: build reliable OCR backends for invoice processing (InvoiceOCR) and captcha solving (CaptchaOCR).

This post covers the architecture decisions, the fine-tuning process, and the pipeline mistakes that cost us significant debugging time.

## The Stack

```
Input documents → Preprocessing → OCR Model Inference → Post-processing → Structured Output
                                        ↑
                              vLLM serving layer
                              (DeepseekOCR / TesseractOCR / EasyOCR)
```

We used **vLLM** for serving DeepseekOCR because its continuous batching dramatically improved throughput for concurrent requests — particularly important when processing invoice batches.

**MinIO** handled document storage. Documents are uploaded to MinIO, a job is queued, and workers pull and process them asynchronously.

## Fine-tuning DeepseekOCR

The base DeepseekOCR model performed well on printed text but struggled with:
- Vietnamese invoice-specific date formats (dd/mm/yyyy, but also dd-mm-yy)  
- Handwritten amendments to printed documents
- Low-contrast amounts on colored invoice backgrounds

Our fine-tuning dataset: 3,200 Vietnamese invoices annotated at the field level (vendor, date, amount, tax code). We used LoRA adapters rather than full fine-tuning to keep the training time reasonable.

**Key insight**: the model didn't need to be re-trained end-to-end — it already knew how to read. We just needed to teach it the output schema: JSON with field names matching our database columns.

## The Pipeline Mistake

Early versions did preprocessing → inference → post-processing sequentially per document. Under load, this was a bottleneck.

The fix: decouple preprocessing (CPU-bound) from inference (GPU-bound) with a queue between them:

```
Preprocessing workers (4× CPU) → Queue → Inference worker (1× GPU) → Post-processing workers (4× CPU)
```

Throughput improved 4×. The GPU was almost always saturated, which is what you want.

## Captcha OCR

CaptchaOCR was a different problem: modern captchas use distortion, rotation, and noise that break general OCR. We found EasyOCR (with custom preprocessing) outperformed DeepseekOCR here — the distortion-specific augmentations in EasyOCR's training made a real difference.

Custom preprocessing pipeline for captchas:
1. Grayscale + threshold
2. Denoise (median filter, kernel=3)
3. Deskew
4. Pad to 128×32 before inference

## Takeaways

- vLLM continuous batching is genuinely worth the setup complexity for production OCR
- Fine-tune on schema, not just accuracy — getting the model to output structured JSON directly saves a ton of post-processing regex
- Decouple CPU and GPU work early — you'll hit this bottleneck anyway
