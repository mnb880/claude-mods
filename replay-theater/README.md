# Replay Theater

After Claude edits your files, a band above the prompt says "Claude changed N things in M files" with a Replay button. Press it (or `r`) and a panel walks you through every change, one at a time, like track changes in Word: the old line crossed out, the new one right under it. Use Back and Next (`b` and `n`) to move, and Done (`d`) to close. Type `/replay` to open the last replay again.

It shows the net change per file, so a line Claude changed three times shows up once. It skips very large files (over 200 KB) and images. It only watches and draws, so it's free.
