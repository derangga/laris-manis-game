// Where the camera is. A function of the shift and its moments alone, like peopleOf, so that a
// pause, a late frame or a resize can never leave it on the way.
import { mixCameras } from "@laris/renderer/3d/camera";
import type { Camera } from "@laris/renderer/3d/camera";
import type { Model } from "@laris/renderer/3d/glb";
import { inOut } from "@laris/renderer/easing";
import type { Shift } from "@laris/game/shift";
import { present } from "../present";
import { WALK_MS } from "../shift/moments";
import type { Moments } from "../shift/moments";
import { progress } from "../shift/people";

export const camerasOf = ({ cameras }: Model) => ({
  customer: present(cameras.get("Camera_Customer"), "the customer camera"),
  work: present(cameras.get("Camera_Work"), "the work camera"),
  pay: present(cameras.get("Camera_Pay"), "the pay camera"),
});

export function cameraAt(
  { customer, work, pay }: ReturnType<typeof camerasOf>,
  { index }: Shift,
  { arrivedAt, payingAt, departure }: Moments,
  time: number,
  still: boolean,
): Camera {
  // The view at `now` of a move that started at `since`. With reduced motion it cuts.
  const move = (from: Camera, to: Camera, since: number, now: number) => {
    const t = still ? Number(now >= since) : inOut(progress(now, since, WALK_MS));
    if (t === 0) {
      return from;
    }
    return t === 1 ? to : mixCameras(from, to, t);
  };
  // Where it was as the last customer left: on the way to their money, if they paid.
  const left = () =>
    departure?.served && departure.payingAt !== undefined
      ? move(work, pay, departure.payingAt, departure.at)
      : work;

  // Nobody is next, so it watches them go.
  if (departure?.index === index) {
    return move(left(), customer, departure.at, time);
  }
  // Where it was as this customer started to walk up: the first one finds it at the customers.
  const from = departure ? move(left(), customer, departure.at, arrivedAt) : customer;
  const walking = (now: number) => move(from, work, arrivedAt, now);
  return payingAt === undefined ? walking(time) : move(walking(payingAt), pay, payingAt, time);
}
