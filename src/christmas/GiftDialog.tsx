'use client';

import React, { useEffect, useRef } from 'react';
import Image from 'next/image';
import { useT } from '@/i18n/I18nContext';
import { GIFTS } from './giftsData';

type GiftDialogProps = { index: number; onClose: () => void };

/** Ventana de Windows 98 con la foto y la dedicatoria de un regalo. */
export const GiftDialog = ({ index, onClose }: GiftDialogProps) => {
  const { t } = useT();
  const closeRef = useRef<HTMLButtonElement>(null);
  const gift = GIFTS[index];

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previous?.focus({ preventScroll: true });
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center p-2 bg-black/40"
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onClose();
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="gift-title"
        aria-describedby="gift-text"
        onKeyDown={(event) => {
          // Solo hay un control enfocable: el foco permanece en el diálogo
          if (event.key === 'Tab') event.preventDefault();
        }}
        className="christmas-gift-dialog win-raised bg-face text-window-text p-[3px] w-full max-w-[480px] flex flex-col"
        style={{ maxHeight: 'calc(100dvh - 16px)' }}
      >
        <h2 id="gift-title" className="win-titlebar-active m-0 px-1.5 py-1 text-[12px] font-bold">
          {t('christmas.giftTitle', { current: index + 1, total: GIFTS.length })}
        </h2>
        <div className="win-sunken bg-window mt-[3px] p-3 min-h-0 overflow-y-auto">
          <Image
            src={gift.photo}
            alt={t(gift.altKey)}
            width={gift.width}
            height={gift.height}
            unoptimized
            priority
            className="block mx-auto w-auto h-auto max-w-full max-h-[46dvh] border border-shadow-3d"
            style={{ imageRendering: 'auto' }}
          />
          <p id="gift-text" className="m-0 mt-3 text-[14px] leading-relaxed whitespace-pre-line">
            {t(gift.textKey)}
          </p>
        </div>
        <div className="flex justify-center p-2">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="win-button win-button-default min-w-[90px] min-h-[28px]"
          >
            {t('dialog.close')}
          </button>
        </div>
      </section>
    </div>
  );
};
