// What moves on the map of World 3, made by design/3d/warung-look-3/scripts.
import data from "./bakery.json";
import { moveMap } from "./life";
import large from "./bakery-life-large.webp";
import small from "./bakery-life.webp";

export default (picture: HTMLImageElement) => moveMap(picture, { data, small, large });
