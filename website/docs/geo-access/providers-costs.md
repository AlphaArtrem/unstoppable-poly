---
sidebar_position: 5
title: Providers and costs
---

# Providers and costs

Approximate prices, checked 2026-12-22. Verify at the provider before you buy (F49).

| Provider | Cheapest usable plan | Approx. cost | Region notes |
| - | - | - | - |
| **Oracle Cloud Always Free** | Ampere A1 Flex (ARM), up to 4 OCPU / 24 GB (Always Free allowance) | **$0** | Free ARM capacity is often scarce; a card is required for sign-up. Pick an allowed region (e.g. Stockholm/Amsterdam/Zurich where available; avoid Frankfurt/London). |
| **Vultr** | Cloud Compute 1 vCPU / 512 MB; $2.50 is IPv6-only, **$3.50 with IPv4** | $3.50/mo | Pick Stockholm, Amsterdam, Helsinki or another allowed region; avoid London/Frankfurt/Paris. |
| **AWS Lightsail** | 512 MB / 2 vCPU; $3.50 IPv6-only, **$5 with public IPv4** | $5/mo | `eu-west-1` (Ireland) or `eu-north-1` (Stockholm). Avoid London/Frankfurt/Paris. |
| **DigitalOcean** | Basic Droplet 512 MB / 1 vCPU | ~$4/mo | Amsterdam (API-open) is the safe EU pick; avoid London/Frankfurt. |
| **Hetzner Cloud** | CAX11 (ARM, 2 vCPU / 4 GB) or CX22 (x86) | ~€3.29-€3.79/mo | Helsinki (Finland) is allowed; Ashburn (US) and Singapore are close-only. |
| **AWS EC2** | `t4g.nano` / `t3.micro` + public IPv4 ($0.005/h, about $3.60/mo) | ~$6-$12/mo | Usually more expensive than Lightsail for the same job; use `eu-west-1`/`eu-north-1`. |

**Recommendation:** Oracle Cloud Always Free if you can get an ARM instance in an allowed
region (lowest cost, $0); otherwise Vultr at $3.50/mo with IPv4 in Stockholm/Helsinki/Amsterdam,
or Lightsail $5/mo in Ireland (`eu-west-1`) if you prefer AWS. An IPv6-only plan works only if
the VPS has working IPv6 egress to Polymarket's hosts; IPv4 is the safer default. This app
needs very little: one Node process, about 1 GB RAM is comfortable (512 MB works but leaves
little headroom for `next build`; build on a larger machine or add 1-2 GB swap).
