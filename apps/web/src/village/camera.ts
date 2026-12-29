// Where the camera is. A function of the shift and its moments alone, like peopleOf, so that a
// pause, a late frame or a resize can never leave it on the way.
import { mixCameras } from "@laris/renderer/3d/camera";
import type { Camera } from "@laris/renderer/3d/camera";
import { multiplyTurns, turnAround } from "@laris/renderer/3d/math";
import { inOut } from "@laris/renderer/easing";
import type { Look3Model } from "@laris/renderer/look3/model";
import type { Shift } from "@laris/game/shift";
import { WALK_MS } from "../shift/moments";
import type { Moments } from "../shift/moments";
import { progress } from "../shift/people";
import { GIVE_MS } from "../world/change/step";
import { camerasOf } from "./figures";
import type { Place } from "./places";

// While change is given the camera sees this much wider and looks this much lower, in radians, so
// that everybody stands higher, over the tray and the drawer. It does not move from its place: seen
// from elsewhere, the model has holes.
const WIDER = 1 / 0.85;
const LOWER = 0.056;

const drawerOf = ({ position, rotation, yfov }: Camera): Camera => ({
  position,
  rotation: multiplyTurns(rotation, turnAround([1, 0, 0], -LOWER)),
  yfov: 2 * Math.atan(Math.tan(yfov / 2) * WIDER),
});

// The camera stands still from the first item to the money. Over a work table that is the view of
// the drawer, which then is one camera with the others.
export function viewsOf(model: Look3Model, place: Place) {
  const { wide, count } = camerasOf(model);
  const drawer = place.change ? drawerOf(count) : undefined;
  const rest = (place.table && drawer) || count;
  return { customer: wide, work: rest, pay: rest, drawer };
}

export function cameraAt(
  { customer, work, pay, drawer }: ReturnType<typeof viewsOf>,
  { index, queues }: Shift,
  { arrivedAt, payingAt, takenAt, departure, reportAt }: Moments,
  time: number,
  still: boolean,
): Camera {
  // With two queues it never leaves the counter, where the page has its buttons.
  // Nor in the profit report, whose number panel is where the counter is.
  if (queues || reportAt !== undefined) {
    return work;
  }
  // The view at `now` of a move that started at `since`. With reduced motion it cuts.
  const move = (from: Camera, to: Camera, since: number, now: number, ms = WALK_MS) => {
    const t = still ? Number(now >= since) : inOut(progress(now, since, ms));
    if (t === 0) {
      return from;
    }
    return t === 1 ? to : mixCameras(from, to, t);
  };
  // Where it was as the last customer left: with them while they took their change, or on the way to
  // their money, if they paid.
  const left = () => {
    if (departure?.changed && drawer) {
      return drawer;
    }
    return departure?.served && departure.payingAt !== undefined
      ? move(work, pay, departure.payingAt, departure.at)
      : work;
  };
  // When it leaves them. It stays while they take their change.
  let off = departure?.at ?? arrivedAt;
  if (departure?.changed && drawer) {
    off += Math.min(GIVE_MS, departure.hold);
  }

  // Nobody is next, so it watches them go.
  if (departure?.index === index) {
    return move(left(), customer, off, time);
  }
  // Where it was as this customer started to walk up: the first one finds it at the customers.
  const from = departure ? move(left(), customer, off, arrivedAt) : customer;
  // It is at the counter when they are, also if it left late.
  const start = Math.max(arrivedAt, off);
  const walking = (now: number) => move(from, work, start, now, arrivedAt + WALK_MS - start);
  if (payingAt === undefined) {
    return walking(time);
  }
  const paid = (now: number) => move(walking(payingAt), pay, payingAt, now);
  // The time of the last customer's note is before this one paid.
  return drawer && takenAt !== undefined && takenAt >= payingAt
    ? move(paid(takenAt), drawer, takenAt, time)
    : paid(time);
}
