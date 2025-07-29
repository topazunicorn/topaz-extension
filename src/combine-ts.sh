#!/bin/bash

# --- Configuration ---
OUTPUT_FILE="all_scripts.ts"
BOX_WIDTH=78 # The total width of the comment box (inside the /* */)
# --- End Configuration ---

# Ensure the output file is empty before we start
> "$OUTPUT_FILE"

echo "Searching for .ts files and combining them into '$OUTPUT_FILE'..."

# Use the robust `find | while read` pattern for safety with all filenames
find . -type f -name "*.ts" ! -name "$OUTPUT_FILE" -print0 | while IFS= read -r -d '' file; do
    
    # --- Build the Header ---
    
    # 1. Get the length of the filename
    filename_len=${#file}
    
    # 2. Calculate the padding needed on each side to center the text
    # Total space for padding is Box Width - length of filename - 2 spaces (one on each side)
    padding_total=$((BOX_WIDTH - filename_len - 2))
    
    # Handle cases where the filename is too long for the box
    if [ $padding_total -lt 0 ]; then
        padding_total=0
    fi
    
    padding_left=$((padding_total / 2))
    padding_right=$((padding_total - padding_left))
    
    # 3. Create the padding strings
    left_padding=$(printf "%${padding_left}s")
    right_padding=$(printf "%${padding_right}s")

    # 4. Create the top/bottom borders
    border_line=$(printf '*%.0s' $(seq 1 $BOX_WIDTH))

    # --- Write to the output file ---
    
    {
        echo "/*$border_line*/"
        echo "/*$left_padding $file $right_padding*/"
        echo "/*$border_line*/"
        cat "$file"
        echo # Add a newline after the file content
        echo # Add another for extra spacing
    } >> "$OUTPUT_FILE"

done

echo "Done. All scripts have been combined into '$OUTPUT_FILE'."
