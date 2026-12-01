# 3-Person Unity Team Workflow (Keegan, Andrew, Chris)

**Pinned Unity Version:** `6000.3.27f2` (`unity/ProjectSettings/ProjectVersion.txt`)  
**Render Pipeline:** URP `17.3.0` (`unity/Packages/manifest.json`)  
**Integration Branch:** `unity-switch`

---

## 1. Pinned Toolchain (All 3 Teammates)
- Install **Unity `6000.3.27f2`** in Unity Hub.
- **Rule:** Never upgrade Unity without all three agreeing — a patch bump rewrites `.unity` / `.asset` headers across the repo.
- Install **Git**, **Git LFS**, and **.NET SDK** (for running `dotnet test tests/SimTests`).

---

## 2. One-Time Machine Setup
1. **Clone & pull LFS assets:**
   ```bash
   git clone https://github.com/Keeeeeeeeg/dawgs_uprising.git
   cd dawgs_uprising
   git checkout unity-switch
   git lfs install
   git lfs pull
   ```
2. **Configure `UnityYAMLMerge` (Smart Merge)** inside the repo (matches `.gitattributes`):
   - **Windows (`6000.3.27f2`):**
     ```powershell
     git config merge.unityyamlmerge.name "Unity SmartMerge"
     git config merge.unityyamlmerge.driver '"C:/Program Files/Unity/Hub/Editor/6000.3.27f2/Editor/Data/Tools/UnityYAMLMerge.exe" merge -p %O %B %A %A'
     ```
   - **macOS (`6000.3.27f2`):**
     ```bash
     git config merge.unityyamlmerge.name "Unity SmartMerge"
     git config merge.unityyamlmerge.driver '"/Applications/Unity/Hub/Editor/6000.3.27f2/Unity.app/Contents/Tools/UnityYAMLMerge" merge -p %O %B %A %A'
     ```
3. **Add project to Unity Hub:**
   - Open **Unity Hub** -> **Projects** -> **Add** -> **Add project from disk** -> select `dawgs_uprising/unity`.

---

## 3. Daily Branch & Sync Workflow
- **`unity-switch` is the shared, always-compiling, always-playable trunk.**
- Create short-lived task branches per feature or asset (`keeg/rifleman-rig`, `andrew/poi-hud`, `chris/sim-capture`).
- Pull/rebase from `origin/unity-switch` at the start of every session, and merge back via GitHub PR every 1–2 days so no one drifts far.
- Once we are fully off the browser prototype, treat `main` as frozen reference-only.

---

## 4. Preventing Unity Merge Conflicts
1. **One owner per `.unity` scene at a time:** Never have two people edit the same scene file simultaneously.
2. **Prefab-first & ScriptableObject-first:** Put units, buildings, POIs, and HUD widgets into `Assets/Prefabs/Units/`, `Assets/Prefabs/POIs/`, `Assets/Prefabs/UI/`, and `Assets/Data/`.
3. **Additive Sub-Scenes:** Split large maps/UI into additive scenes (`Map_Terrain.unity`, `Map_Lighting.unity`, `HUD.unity`) so art, UI, and gameplay programmers work with zero overlap.
4. **Golden `.meta` rule:** Always commit `.meta` files alongside every new, moved, or deleted asset/folder. Always move/rename assets **inside the Unity Editor** (never in File Explorer/Finder) so prefab GUID references never break.
5. **Verify C# Sim before pushing:**
   ```bash
   dotnet test tests/SimTests
   ```

---

## 5. Sharing Playable Builds
- **Day-to-day testing:** `git pull` + hit **Play** in Unity Editor (`unity/Library/` stays local and Git LFS only downloads changed assets).
- **Playtest builds:** Build from `unity-switch` using a shared Windows build script (or CI artifact) so all three teammates test the exact same `.exe`.
