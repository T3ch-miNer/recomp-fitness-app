# Exercise illustrations

The JSON files in this folder hold drawing data from
[Workout Guide](https://github.com/bryllim/workout-guide) by
[Bryl Lim](https://bryllim.com), which builds on pose artwork from
[Everkinetic](https://github.com/everkinetic/data).

Licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
This folder stays under that licence. The rest of Recomp is not covered by it.

**Changes made:** the path data of each frame (`packages/workout-guide/assets/<slug>/frame-N.svg`)
was copied into one JSON file per exercise, and the app draws it in the current
theme colour. The geometry is unchanged. Each file is named after its Workout
Guide slug, so any frame can be traced back to its original.
