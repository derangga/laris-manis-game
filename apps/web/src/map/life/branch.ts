// What moves on the map of World 6, made by design/3d/warung-look-3/scripts.
import data from "./branch.json";
import { moveMap } from "./life";
import large from "./branch-life-large.webp";
import small from "./branch-life.webp";

export default (picture: HTMLImageElement) => moveMap(picture, { data, small, large });
