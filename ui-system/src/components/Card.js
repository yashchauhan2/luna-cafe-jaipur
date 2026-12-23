import { memo } from 'react';
import Image from 'next/image';

function Card({
  title,
  subtitle,
  image,
  price,
  oldPrice,
  rating,
  time,
  className = '',
  onAdd,
  quantity = 0
}) {
  return (
    <div
      className={`group bg-surface rounded-2xl border border-border overflow-hidden transition-colors duration-150 hover:border-text-muted/30 cursor-pointer flex flex-col h-full ${className}`}
    >
      {/* Dish Photo */}
      <div className="relative w-full h-44 sm:h-48 bg-secondary overflow-hidden shrink-0">
        {image ? (
          <Image
            src={image}
            alt={title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-secondary text-xs text-text-muted">
            No photo
          </div>
        )}

        {/* High-contrast meta tags over photo */}
        <div className="absolute inset-x-0 top-0 p-3 flex justify-between items-start pointer-events-none">
          <span className="bg-surface/95 border border-border px-2 py-1 rounded-md flex items-center gap-1 text-xs font-medium text-text-main tabular-nums shadow-xs">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="w-3.5 h-3.5 text-primary" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
            </svg>
            {rating || "4.5"}
          </span>

          <span className="bg-surface/95 border border-border px-2 py-1 rounded-md flex items-center gap-1 text-xs font-medium text-text-main tabular-nums shadow-xs whitespace-nowrap">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="w-3.5 h-3.5 text-text-muted" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
            </svg>
            {time || "12 mins"}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-4">
        <div className="flex justify-between items-start gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-medium text-text-main leading-snug truncate">
              {title}
            </h3>
            <p className="text-xs text-text-muted mt-1 truncate">{subtitle}</p>
          </div>
          <div className="text-right shrink-0">
            {oldPrice && (
              <span className="block text-xs text-text-muted line-through tabular-nums">
                {oldPrice}
              </span>
            )}
            <span className="font-semibold text-text-main text-base tabular-nums">
              {price}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border">
          <span className={`text-xs font-medium tabular-nums ${quantity > 0 ? 'text-primary' : 'text-text-muted'}`}>
            {quantity > 0 ? `${quantity} in cart` : 'Available'}
          </span>

          {onAdd && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAdd();
              }}
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-[background-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                quantity > 0
                  ? 'bg-primary text-white hover:bg-[#b54423]'
                  : 'bg-secondary text-text-main hover:bg-primary hover:text-white border border-border'
              }`}
              aria-label={`Add ${title} to cart`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m7-7H5" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default memo(Card);
