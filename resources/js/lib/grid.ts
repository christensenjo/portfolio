// The cell size is odd, so half-rows alternate floor/ceil: any `half` + `otherHalf` pair lands back on a gridline.
export const halfRows = (cellSize: number) => {
    const half = Math.floor(cellSize / 2);

    return { half, otherHalf: cellSize - half };
};

// `mx-auto` centres an odd-width column on a half pixel at even viewport widths, blurring 1px lines on 1x screens.
export const centeredColumn = (width: number) => ({
    width: `${width}px`,
    marginLeft: `max(0px, round(down, (100% - ${width}px) / 2, 1px))`,
});
