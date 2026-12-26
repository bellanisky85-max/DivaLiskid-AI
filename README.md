# DivaLiskid AI

DivaLiskid AI is an all-in-one assistant coordinated by **DivaLiskid Core**.

## AI architecture

- **DivaLiskid Core** is the first-party task-intelligence and orchestration layer. It classifies requests, selects workflows, and chooses an inference route.
- **DivaLiskid Native Engine** is the product's preferred inference integration. It calls an open-weight language model through the Cloudflare Workers AI binding.
- The initial configured model is `@cf/google/gemma-4-26b-a4b-it`. The model weights are published by Google; DivaLiskid does not claim to have trained or own those weights.
- OpenRouter free models and Gemini free tier are fallback routes. They are not the product's identity.

## Cloudflare setup

The Worker configuration declares an `AI` binding. Deploying the Worker requires Workers AI to be available to the Cloudflare account. No model API key is required for the binding itself.

Cloudflare currently provides a daily Workers AI free allocation, but it is limited and practical request volume varies by model and response size. Usage above the free allocation may require a Workers Paid plan. This does not provide unlimited free inference.

## Verification

Run `npm test` and `npm run build`. The live Native Engine is considered operational only after a deployed authenticated chat request returns an engine label beginning with `DivaLiskid Native Engine` and the configured model ID.
