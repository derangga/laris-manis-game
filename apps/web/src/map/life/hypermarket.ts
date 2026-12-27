// What moves on the map of World 5, made by design/3d/warung-look-3/scripts.
import data from "./hypermarket.json";
import { moveMap } from "./life";
import large from "./hypermarket-life-large.webp";
import small from "./hypermarket-life.webp";

export default (picture: HTMLImageElement) => moveMap(picture, { data, small, large });
