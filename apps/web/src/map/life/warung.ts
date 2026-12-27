// What moves on the map of World 1, made by design/3d/warung-look-3/scripts.
import data from "./warung.json";
import { moveMap } from "./life";
import large from "./warung-life-large.webp";
import small from "./warung-life.webp";

export default (picture: HTMLImageElement) => moveMap(picture, { data, small, large });
