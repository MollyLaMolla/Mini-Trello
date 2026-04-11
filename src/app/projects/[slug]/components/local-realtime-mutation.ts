const LOCAL_REALTIME_SUPPRESSION_WINDOW_MS = 4000;

let pendingLocalMutationEvents = 0;
let lastLocalMutationAt = 0;

export function markLocalRealtimeMutation() {
  pendingLocalMutationEvents += 1;
  lastLocalMutationAt = Date.now();
}

export function shouldSuppressNextRealtimeRefresh() {
  const isWithinSuppressionWindow = Date.now() - lastLocalMutationAt <= LOCAL_REALTIME_SUPPRESSION_WINDOW_MS;

  if (!isWithinSuppressionWindow) {
    pendingLocalMutationEvents = 0;
    return false;
  }

  if (pendingLocalMutationEvents <= 0) {
    return false;
  }

  pendingLocalMutationEvents -= 1;
  return true;
}