'use client';

import { useLang, useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import { ROOM_LIST } from './rooms';

export default function RoomPicker({ value, onChange, className }) {
  const t = useT();
  const { lang } = useLang();
  return (
    <div role="group" aria-label={t('Elige el espacio', 'Choose the room')} className={cn('grid grid-cols-6 gap-2', className)}>
      {ROOM_LIST.map((room, i) => (
        <button
          key={room.id}
          type="button"
          aria-pressed={room.id === value}
          onClick={() => onChange(room.id)}
          className={cn(
            i < 3 ? 'col-span-2' : 'col-span-3', // cinco: tres arriba y dos abajo, sin hueco
            'relative h-14 min-w-0 overflow-hidden rounded-2xl border-2 text-base font-bold text-white transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white',
            room.id === value ? 'border-neon-blue' : 'border-white/20 hover:border-white/60',
          )}
        >
          <img src={room.photo} alt="" width={200} height={200} loading="lazy" className={cn('absolute inset-0 h-full w-full object-cover object-[50%_70%]', room.id === value ? 'opacity-60' : 'opacity-35')} />
          <span className="relative [text-shadow:0_1px_6px_#000]">{room.name[lang === 'EN' ? 'en' : 'es']}</span>
        </button>
      ))}
    </div>
  );
}
