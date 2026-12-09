import { useAccount } from '@/api/account';
import Svg, { Ellipse, Circle, Path, Rect } from 'react-native-svg';

export type AvatarGender = 'male' | 'female' | 'other' | null | undefined;

/** Student uniform colour (same as the staff web's student avatars). */
const SHIRT = '#4B18AA';
const SKIN = '#F2C4A0';

/**
 * Original vector avatar for a person without a photo: female = long hair, male = short hair,
 * other (or unknown) = a soft rounded crop. Same drawing as the staff web's default avatars.
 */
export function DefaultAvatar({ gender, size }: { gender: AvatarGender; size: number }) {
  const f = gender === 'female';
  const m = gender === 'male';
  const hair = f ? '#4A2E22' : m ? '#2B2724' : '#5B3A29';
  return (
    <Svg
      testID={`avatar-${f ? 'female' : m ? 'male' : 'other'}`}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      style={{ borderRadius: size / 2 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Rect width="64" height="64" fill="#DCE6F2" />
      {f ? <Path d="M13 40c0-17 8-28 19-28s19 11 19 28v24H13z" fill={hair} /> : null}
      <Path d="M10 64c0-11 10-18 22-18s22 7 22 18z" fill={SHIRT} />
      <Path d="M27 41h10v7c0 3-10 3-10 0z" fill="#E3AE88" />
      <Ellipse cx="32" cy="30" rx="11.5" ry="13" fill={SKIN} />
      <Ellipse cx="20.5" cy="31" rx="2" ry="3" fill={SKIN} />
      <Ellipse cx="43.5" cy="31" rx="2" ry="3" fill={SKIN} />
      <Path
        d={
          f
            ? 'M20 30c0-10 5-16 12-16s12 6 12 15c-6-1-10-4-12-8-2 5-7 8-12 9z'
            : m
              ? 'M20.5 29c-1-10 4-15.5 11.5-15.5S44.5 19 43.5 29c-1-4-2-6-3.5-7-3 2-10 2-16 0-1.5 1-2.5 3-3.5 7z'
              : 'M19.5 32c-1.5-12 4.5-19 12.5-19s14 7 12.5 19c-.8-4-2.4-7-4.5-8.5-4 3.5-11 4.5-17 1.5-1.6 1.5-2.8 4-3.5 7z'
        }
        fill={hair}
      />
      <Circle cx="27.5" cy="31" r="1.4" fill="#2B2724" />
      <Circle cx="36.5" cy="31" r="1.4" fill="#2B2724" />
      <Path
        d="M28.5 38.6c2 1.6 5 1.6 7 0"
        stroke="#B5603F"
        strokeWidth={1.4}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M23.3 27.8c1.4-.9 3.1-1.1 4.7-.5M36 27.3c1.6-.6 3.3-.4 4.7.5"
        stroke={hair}
        strokeWidth={m ? 1.6 : 1.2}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** The signed-in student's default avatar (no photos in V1). */
export function MyAvatar({ size }: { size: number }) {
  return <DefaultAvatar gender={useAccount().student?.gender} size={size} />;
}
