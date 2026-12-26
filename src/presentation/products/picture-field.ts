import { Alignment, Arrangement, Column, Icon, Image, Modifier, Row, mutableStateOf, remember, rememberCoroutineScope } from "compose-typescript";
import { type PickedFiles } from "compose-typescript/files";
import { processImage, rememberImageCropper } from "compose-typescript/image";
import { Button, Colors, Dialog, Shapes, Text, Typography } from "compose-typescript/ui";
import { FileDropZone } from "compose-typescript/ui/files";
import { ImageCropper } from "compose-typescript/ui/image";
import { Icons } from "../shared/icons.ts";

const MAX_BYTES = 15 * 1024 * 1024;
const PROBLEMS = { type: "This is not a picture. Take a JPEG, PNG, or WebP.", size: "This picture is larger than 15 MB.", count: "One picture is enough.", folder: "This is a folder. Take a single picture." } as const;

const addressOf = (blob: Blob): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

const CropDialog = ({ file, onDone, onClose }: { file: File | null; onDone: (address: string) => void; onClose: () => void }): void => {
  const cropper = rememberImageCropper({ aspectRatio: 1 });
  const scope = rememberCoroutineScope();
  const isWorking = remember(() => mutableStateOf(false));
  const hasFailed = remember(file, () => mutableStateOf(false));
  const use = (): void => {
    const crop = cropper.toOptions();
    if (!file || !crop) return;
    isWorking.value = true;
    scope.launch(async (signal) => {
      try {
        const { file: square } = await processImage(file, { ...crop, resize: { width: 480, height: 480, fit: "cover" } });
        const address = await addressOf(square);
        if (!signal.aborted) onDone(address);
      } catch {
        if (!signal.aborted) hasFailed.value = true;
      } finally {
        isWorking.value = false;
      }
    });
  };
  Dialog({ open: file !== null, onDismissRequest: onClose, label: "Cut out the picture" }, () => {
    if (!file) return;
    Column({ verticalArrangement: Arrangement.spacedBy(16), horizontalAlignment: Alignment.Stretch }, () => {
      Text("Cut out the picture", { as: "h2", style: Typography.title });
      ImageCropper({
        state: cropper, src: file, height: 300,
        labels: {
          area: "Part of the picture to keep", hint: "Drag the picture, or use the arrow keys. Plus and minus zoom.", zoom: "Zoom", rotateLeft: "Turn left", rotateRight: "Turn right", reset: "Start again",
          failed: "This browser cannot show the picture. Try a JPEG or a PNG.",
        },
      });
      if (hasFailed.value) Text("The picture could not be used. Try another one.", { as: "p", color: Colors.error, modifier: Modifier.attr("role", "alert") });
      Row({ horizontalArrangement: Arrangement.spacedBy(8, Arrangement.End) }, () => {
        Button({ variant: "outlined", onClick: onClose }, () => Text("Cancel"));
        Button({ onClick: use, loading: isWorking.value, enabled: cropper.isReady }, () => Text("Use picture"));
      });
    });
  });
};

/** A picture of a product: dropped, chosen, or taken with a phone, and cut to a square. */
const PictureField = ({ value, onChange }: { value: string | null; onChange: (address: string | null) => void }): void => {
  const file = remember(() => mutableStateOf<File | null>(null));
  const problem = remember(() => mutableStateOf<string | null>(null));
  const onPick = ({ files, rejected }: PickedFiles): void => {
    file.value = files[0] ?? null;
    problem.value = files.length || !rejected.length ? null : PROBLEMS[rejected[0].reason];
  };
  Column({ modifier: Modifier.fillMaxWidth().semantics({ role: "group", label: "Picture" }), verticalArrangement: Arrangement.spacedBy(8), horizontalAlignment: Alignment.Stretch }, () => {
    Text("Picture", { style: Typography.label });
    if (value) {
      Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, modifier: Modifier.css({ gap: "16px" }) }, () => {
        Image({ src: value, contentDescription: "Picture of the product", width: 144, height: 144, modifier: Modifier.size(144).borderRadius(Shapes.medium) });
        Button({ variant: "outlined", leadingIcon: () => Icon(Icons.close, { size: 18 }), onClick: () => onChange(null) }, () => Text("Remove picture"));
      });
    }
    FileDropZone({
      label: value ? "Drop another picture here, or choose one" : "Drop a picture here, or choose one", hint: "JPEG, PNG, or WebP, up to 15 MB", dropLabel: "Let go to use it", accept: "image/*", maxBytes: MAX_BYTES, onPick,
      contentPadding: 20,
    });
    if (problem.value) Text(problem.value, { as: "p", color: Colors.error, style: Typography.bodySmall, modifier: Modifier.attr("role", "alert") });
  });
  CropDialog({
    file: file.value, onClose: () => { file.value = null; },
    onDone: (address) => {
      file.value = null;
      onChange(address);
    },
  });
};
export default PictureField;
