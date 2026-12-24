'use client';

import React, { useEffect, useRef } from 'react';
import { GuideCharacter } from '@/guide/GuideCharacter';
import { useT } from '@/i18n/I18nContext';

type ChristmasMessageProps = { style: React.CSSProperties; onContinue: () => void };

/** El mensaje llega como una notificación de Windows 98. */
export const ChristmasMessage = ({ style, onContinue }: ChristmasMessageProps) => {
  const { t } = useT();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    buttonRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="christmas-message-title"
      aria-describedby="christmas-message-text"
      onKeyDown={(event) => {
        // Solo hay un control: el foco permanece en el diálogo
        if (event.key === 'Tab') event.preventDefault();
      }}
      className="christmas-message absolute win-raised bg-face text-window-text p-[3px]"
      style={style}
    >
      <h2 id="christmas-message-title" className="win-titlebar-active m-0 px-1.5 py-1 text-[12px] font-bold">
        {t('christmas.messageTitle')}
      </h2>
      <div className="win-sunken bg-window mt-[3px] p-3 flex items-center gap-3">
        <div className="flex-shrink-0">
          <GuideCharacter character="jandy" pose={0} size="sm" />
        </div>
        <div>
          <p id="christmas-message-text" className="m-0 text-[14px] leading-relaxed">
            {t('christmas.messageText')}
          </p>
          <p className="m-0 mt-2 text-right text-[13px] font-bold">{t('christmas.messageSignature')}</p>
        </div>
      </div>
      <div className="flex justify-center p-2">
        <button
          ref={buttonRef}
          type="button"
          onClick={onContinue}
          className="win-button win-button-default min-w-[90px] min-h-[26px]"
        >
          {t('christmas.continue')}
        </button>
      </div>
    </section>
  );
};
