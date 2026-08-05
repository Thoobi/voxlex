const foundations = {
  primary: {
    0: '#FDF5F4',
    1: '#FDECE8',
    2: '#FFE6DD',
    5: '#EC6243',
    6: '#2D3FFF',
    8: '#B72E0E',
  },
  secondary: {
    1: '#FEF6E9',
    2: '#FDEACA',
    3: '#FBD9A0',
    6: '#F5A623',
    8: '#AE7618',
  },
  grey: {
    1: '#EDEDED',
    2: '#D3D3D5',
    3: '#A8A9AA',
    4: '#8C8C90',
    5: '#696A6F',
    6: '#48494F',
    7: '#3D3E43',
    8: '#333438',
    10: '#202124',
    11: '#040202',
    12: '#202124',
  },
  tertiary: {
    1: '#E8E8EA',
    4: '#6F6F7B',
    5: '#434354',
  },
  success: {
    1: '#E6F2EA',
    2: '#C3E1CD',
    4: '#6FC273',
    6: '#05802E',
    7: '#04802E',
  },
  warning: {
    1: '#FFF4E6',
    6: '#F0A556',
    8: '#AF6C2B',
  },
  error: {
    1: '#FEEBEB',
    2: '#FCE5E5',
    3: '#FFDEDE',
    6: '#F63B3B',
    8: '#AF2A2A',
  },
  info: {
    1: '#E8FDFA',
    6: '#10A392',
    9: '#0D8375',
  },
  accent: {
    orange: '#F5A623',
    flame: '#F56C27',
    teal: '#E9FCF9',
    blue: '#EEF6FF',
  },
  purple: {
    1: '#F8EDFF',
    6: '#7A32AC',
  },
  violet: {
    1: '#DCE3FE',
  },
  // App surfaces (page/card/input backdrops used across screens)
  surface: {
    page: '#FFFBF3',
    card: '#FFF4E0',
    input: '#F9F9FA',
    header: '#BB2811', // dashboard top bar — not in the vendor palette, rider-only
  },
  base: {
    black: '#0A0A0A',
    white: '#FFFFFF',
    border: '#E6E0E91F',
    placeholder: '#FFFFFF80',
  },
} as const;

export const colors = {
  foundations,
  // Dark tokens haven't been designed yet — mirror light so a device in dark
  // mode never hits an invalid color. Swap in real values when design lands.
  foundationsDark: foundations,
} as const;
