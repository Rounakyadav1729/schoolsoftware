import { useRef } from 'react';
import { Avatar } from 'primereact/avatar';
import { Button } from 'primereact/button';
import { useToast } from '../context/ToastContext';

const MAX_BYTES = 1.5 * 1024 * 1024;

// Resize + compress in the browser so base64 payloads stay small
const toDataUrl = (file, maxSize = 400) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

export default function ImageUpload({ value, onChange, label = 'Upload photo', shape = 'circle', size = 'xlarge', fallback = 'pi pi-user' }) {
  const input = useRef(null);
  const toast = useToast();

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image file');
    if (file.size > MAX_BYTES * 3) return toast.error('Image is too large (max ~4 MB)');
    try {
      onChange(await toDataUrl(file));
    } catch {
      toast.error('Could not read that image');
    }
  };

  return (
    <div className="flex align-items-center gap-3">
      <Avatar image={value || undefined} icon={value ? undefined : fallback} size={size} shape={shape} className="img-upload-avatar" />
      <div className="flex flex-column gap-2">
        <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
        <Button type="button" label={label} icon="pi pi-upload" size="small" outlined onClick={() => input.current.click()} />
        {value && (
          <Button type="button" label="Remove" icon="pi pi-trash" size="small" text severity="danger" onClick={() => onChange('')} />
        )}
      </div>
    </div>
  );
}
