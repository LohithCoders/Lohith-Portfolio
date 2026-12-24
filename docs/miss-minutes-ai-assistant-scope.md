# Miss Minutes AI assistant extension scope

The 3D companion is a presentation layer only. It has no model provider, network calls, or AI generated answers.

For a future assistant, keep the conversation in an accessible DOM panel outside the WebGL canvas. Give the assistant a typed context containing the current route or authored section ID and retrieve answers only from approved portfolio data. Do not infer biography, credentials, dates, metrics, or project results. Keep provider credentials in a server route backed by environment variables; the browser should call that route without receiving secrets.

The existing companion controls and animation component can remain independent from the assistant. A future bridge can expose a small typed `onAssistantRequest(context)` callback and invoke only clips confirmed in the GLB, such as `Wave` or `Thinking`. Add streaming, cancellation, error states, and reduced-motion-aware visual feedback to the DOM panel. Preserve the existing soundtrack controls and do not add voice or sound without a separate request.

Before implementation, decide the approved portfolio data sources, provider, privacy and retention behavior, and whether the assistant is text-only. This document defines scope; it does not enable an assistant.
