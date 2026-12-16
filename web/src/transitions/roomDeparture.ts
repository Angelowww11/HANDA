export type RoomArrivalHandle = { exit: () => Promise<void>; finish: () => void };
let active: RoomArrivalHandle | undefined;
export function registerRoomDeparture(controller: RoomArrivalHandle) {
  active = controller;
  return () => {
    if (active === controller) active = undefined;
  };
}
export const exitRoom = () => active?.exit() ?? Promise.resolve();
export const finishRoomArrival = () => active?.finish();
