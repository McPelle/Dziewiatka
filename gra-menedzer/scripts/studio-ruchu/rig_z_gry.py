# Odtworzenie pliku bazowego rigu (SILNIK_BAZA) z modelu piłkarza zapisanego w grze (src/ui/three/modelPilkarza.ts → glb).
# Import glTF w Blenderze odtwarza osie kości MPFB „game_engine” 1:1 — sprawdzone: klipy studia wygenerowane na tym rigu
# różnią się od klipów z oryginalnego .blend o ≤ 1e-5 (kwaterniony). Użycie (studio.mjs robi to samo, gdy brak SILNIK_BAZA):
#   blender -b --python rig_z_gry.py -- <pilkarz.glb> <wyjscie.blend>
import bpy, sys
argv = sys.argv[sys.argv.index('--') + 1:]
src, dst = argv[0], argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src, bone_heuristic='BLENDER')
arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
for a in list(bpy.data.actions): bpy.data.actions.remove(a)  # klipy gry nie są potrzebne — studio tworzy własne akcje
arm.animation_data_create()
print('RIG', arm.name, len(arm.data.bones), 'kości →', dst)
bpy.ops.wm.save_as_mainfile(filepath=dst)
