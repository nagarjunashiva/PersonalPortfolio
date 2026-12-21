# Drop-In Custom Avatar Rig (`avatar.glb`)

To replace the built-in stylized cel-shaded avatar with your custom Blender or Mixamo rig:

1. Optimize your exported `.glb` with `@gltf-transform/cli` (already installed in `devDependencies`):
   ```bash
   npx @gltf-transform/cli optimize raw-avatar.glb public/models/avatar.glb --compress meshopt --texture-compress webp --texture-size 1024
   ```
2. Place the resulting file at `public/models/avatar.glb`.
3. In `src/scenes/AvatarRig.tsx`, set:
   ```ts
   export const AVATAR_RIG_CONFIG = {
     useCustomGlb: true,
     url: '/models/avatar.glb',
   } as const;
   ```
4. Recommended bone names for automatic cursor-tracking and socket attachment:
   - `Head` / `mixamorigHead` (cursor look-at + 2:00 AM headphones + Easter egg pixel shades)
   - `Neck` / `mixamorigNeck` (secondary neck pitch/yaw)
   - Animation clips named `Idle`, `Wave`, and `Shrug` (automatically crossfaded via `useAnimations`).
