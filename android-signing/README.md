# Recomp debug signing key

Every CI build signs the phone and watch APKs with this fixed debug key, so new
versions install over the old one and keep your data. It's a debug key for the
sideloaded beta only (password `android`, alias `androiddebugkey`). Don't use it
for a Play Store release.
