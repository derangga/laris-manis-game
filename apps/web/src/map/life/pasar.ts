// What moves on the map of World 2, made by design/3d/warung-look-3/scripts.
import data from "./pasar.json";
import { moveMap } from "./life";
import large from "./pasar-life-large.webp";
import small from "./pasar-life.webp";

export default (picture: HTMLImageElement) => moveMap(picture, { data, small, large });
