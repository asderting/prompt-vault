import { imageThumbUrl, imageFullUrl } from '../api';
import { useCopyImage } from '../hooks/useCopyImage';

interface Props {
  image: any;
  onSetCover: () => void;
  onDelete: () => void;
  onView: () => void;
  dragHandleProps?: any;
}

export default function ImageTile({ image, onSetCover, onDelete, onView, dragHandleProps }: Props) {
  const { copyImage } = useCopyImage();

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = imageFullUrl(image.id);
    a.download = image.filename;
    a.click();
  };

  return (
    <div
      className="group relative rounded-lg overflow-hidden bg-gray-900 cursor-pointer break-inside-avoid mb-3"
      onClick={onView}
      {...dragHandleProps}
    >
      <img
        src={imageThumbUrl(image.id)}
        alt={image.filename}
        className="w-full h-auto"
        loading="lazy"
        style={image.width && image.height ? { aspectRatio: `${image.width}/${image.height}` } : undefined}
      />

      {/* Hover actions */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={(e) => { e.stopPropagation(); onSetCover(); }}
          className="p-1.5 bg-black/60 hover:bg-black/80 rounded text-white text-xs"
          title="Set as Cover"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); copyImage(image.id); }}
          className="p-1.5 bg-black/60 hover:bg-black/80 rounded text-white text-xs"
          title="Copy Image"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
          </svg>
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); handleDownload(); }}
          className="p-1.5 bg-black/60 hover:bg-black/80 rounded text-white text-xs"
          title="Download"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="p-1.5 bg-black/60 hover:bg-red-600/80 rounded text-white text-xs"
          title="Delete"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  );
}
