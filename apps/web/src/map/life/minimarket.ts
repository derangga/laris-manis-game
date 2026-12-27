// What moves on the map of World 4, made by design/3d/warung-look-3/scripts.
import data from "./minimarket.json";
import { moveMap } from "./life";
import large from "./minimarket-life-large.webp";
import small from "./minimarket-life.webp";

export default (picture: HTMLImageElement) => moveMap(picture, { data, small, large });
