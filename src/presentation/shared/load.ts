import { UiState, type MutableState, type ViewModelScope } from "compose-typescript";

/** Asks for something and shows it. What is there already stays until the answer comes, also when that is an error. */
export const loadInto = <T>(state: MutableState<UiState<T>>, scope: ViewModelScope, ask: (signal: AbortSignal) => Promise<T>): void => {
  const start = (): void => {
    state.value = UiState.refreshing(state.value);
    scope.launch(async (signal) => {
      try {
        const data = await ask(signal);
        if (!signal.aborted) state.value = UiState.success(data);
      } catch (error) {
        if (!signal.aborted) state.value = UiState.failed(state.value, error, start);
      }
    });
  };
  start();
};
/** Changes what is shown, if anything is. */
export const updateData = <T>(state: MutableState<UiState<T>>, change: (data: T) => T): void => {
  if (state.value.status === "success") state.value = { ...state.value, data: change(state.value.data) };
};
export const dataOf = <T>(state: UiState<T>): T | null => (state.status === "success" ? state.data : null);
