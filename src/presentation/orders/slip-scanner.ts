import { mutableStateOf, remember } from "compose-typescript";
import { rememberQrScanner } from "compose-typescript/qr";
import { AlertDialog } from "compose-typescript/ui";
import { QrScannerDialog } from "compose-typescript/ui/qr";
import { orderNumberFrom } from "../../domain/slip.ts";
import { rememberNavigate } from "../layout/navigate.ts";
import { orderHref } from "../layout/places.ts";

export interface SlipScannerProps {
  open: boolean;
  onClose: () => void;
}
/** Reads the code on a slip and opens its order. In a file of its own, so its code is downloaded when somebody scans. */
const SlipScanner = ({ open, onClose }: SlipScannerProps): void => {
  const navigate = rememberNavigate();
  const isStrange = remember(() => mutableStateOf(false));
  const scanner = rememberQrScanner({
    onScan: ({ text }) => {
      onClose();
      const number = orderNumberFrom(text);
      if (number) navigate(orderHref(number));
      else isStrange.value = true;
    },
  });
  QrScannerDialog({ open, onDismissRequest: onClose, scanner });
  AlertDialog({
    open: isStrange.value, onDismissRequest: () => { isStrange.value = false; }, title: "This is not one of our slips",
    text: "The code has no order number in it. Slips have theirs in the corner at the top.", confirmLabel: "OK", onConfirm: () => { isStrange.value = false; },
  });
};
export default SlipScanner;
