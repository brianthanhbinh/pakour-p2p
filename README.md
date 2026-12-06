# Pakour P2P

A browser-based procedural parkour racer with peer-to-peer room hosting.

## Play
Open `index.html` from a local web server or publish the repository with GitHub Pages.

- **Create room**: creates a room code. Share it with friends.
- **Join**: enter the host's room code.
- **Play solo**: starts a locally generated course.
- **WASD / arrow keys**: move
- **Space**: jump
- **Shift**: sprint
- **R**: restart
- On mobile, use the on-screen movement and jump controls.

## Deployment
In GitHub, open **Settings → Pages**, select **Deploy from a branch**, choose `main` and `/ (root)`, then save.

## Networking
PeerJS establishes WebRTC data connections using its public signaling service. Players exchange positions directly when a connection succeeds. Network availability depends on the players' networks and browser WebRTC support; some restrictive networks may block direct peer connections.

## Notes
Three.js and PeerJS are loaded from public CDNs. No game backend or account is required.