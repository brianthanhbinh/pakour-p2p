# Pakour P2P

A browser parkour prototype built around generated routes and direct player connections.

## Run locally
Serve this folder over HTTP (for example, with the VS Code Live Server extension), or enable GitHub Pages for the repository.

## Controls
- **WASD / arrow keys** — move
- **Space** — jump
- **Shift** — sprint
- **R** — restart the route
- **Mobile** — use the on-screen directional pad and jump button

## Multiplayer
Choose **Create a room** and share the displayed code. Friends enter that code under **Have a room code?** and press Join. PeerJS uses WebRTC for direct data connections and a public signaling service to help peers find each other. Some networks restrict peer-to-peer traffic, so a connection cannot be guaranteed on every network.

## Technology
- Three.js for 3D rendering
- PeerJS / WebRTC for peer connections
- Plain HTML, CSS, and JavaScript
- External libraries are loaded from public CDNs

## Project status
This is an early playable prototype. Course generation, controls, presentation, and multiplayer synchronization are still being developed.