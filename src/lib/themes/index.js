import defaultsDeep from 'lodash.defaultsdeep';
import {defineMessages} from 'react-intl';

import {
    blockColors as darkModeBlockColors,
    extensions as darkModeExtensions
} from './dark';
import {
    blockColors as highContrastBlockColors,
    extensions as highContrastExtensions
} from './high-contrast';
import {blockColors as defaultColors} from './default';

import defaultIcon from './default/icon.svg';
import highContrastIcon from './high-contrast/icon.svg';
import neonIcon from './default/icon.svg';

const DEFAULT_THEME = 'default';
const HIGH_CONTRAST_THEME = 'high-contrast';
const NEON_THEME = 'neon';
const DARK_THEME = 'dark';

const mergeWithDefaults = colors => defaultsDeep({}, colors, defaultColors);

const messages = defineMessages({
    [DEFAULT_THEME]: {
        id: 'gui.theme.default',
        defaultMessage: 'Original',
        description: 'label for original theme'
    },
    [NEON_THEME]: {
        id: 'gui.theme.neon',
        defaultMessage: 'Neon',
        description: 'label for neon theme'
    },
    [DARK_THEME]: {
        id: 'gui.theme.dark',
        defaultMessage: 'Dark',
        description: 'label for dark mode theme'
    },
    [NEON_THEME]: {
        blocksMediaFolder: 'blocks-media/default',
        colors: {
            ...mergeWithDefaults({}),
            motion: {primary: '#00D9FF', secondary: '#00A9D0', tertiary: '#007FAD', quaternary: '#007FAD'},
            looks: {primary: '#B65CFF', secondary: '#963DDB', tertiary: '#7425B8', quaternary: '#7425B8'},
            sounds: {primary: '#FF4FD8', secondary: '#D936B3', tertiary: '#B52691', quaternary: '#B52691'},
            control: {primary: '#FFB000', secondary: '#D99000', tertiary: '#B87900', quaternary: '#B87900'},
            event: {primary: '#FFF000', secondary: '#D9CC00', tertiary: '#B8AD00', quaternary: '#B8AD00'},
            sensing: {primary: '#00E5FF', secondary: '#00B8CC', tertiary: '#008C9C', quaternary: '#008C9C'},
            pen: {primary: '#00F5A0', secondary: '#00C982', tertiary: '#009E66', quaternary: '#009E66'},
            operators: {primary: '#8CFF00', secondary: '#70CC00', tertiary: '#579E00', quaternary: '#579E00'},
            data: {primary: '#FF8A00', secondary: '#D97200', tertiary: '#B35E00', quaternary: '#B35E00'},
            data_lists: {primary: '#FF5A36', secondary: '#D94828', tertiary: '#B3371F', quaternary: '#B3371F'},
            more: {primary: '#FF477E', secondary: '#D93668', tertiary: '#B52653', quaternary: '#B52653'},
            text: '#FFFFFF', workspace: '#101020', toolbox: '#17172B', toolboxText: '#F3F0FF',
            toolboxHover: '#28284A', toolboxSelected: '#303052', flyout: '#19192E',
            scrollbar: '#69698C', scrollbarHover: '#9292B8', textField: '#292945',
            textFieldText: '#FFFFFF', stackGlow: '#00F5FF', colourPickerStroke: '#FF4FD8'
        },
        extensions: {},
        label: messages[NEON_THEME],
        icon: neonIcon
    },
    [HIGH_CONTRAST_THEME]: {
        id: 'gui.theme.highContrast',
        defaultMessage: 'High Contrast',
        description: 'label for high theme'
    }
});

const themeMap = {
    [DEFAULT_THEME]: {
        blocksMediaFolder: 'blocks-media/default',
        colors: defaultColors,
        extensions: {},
        label: messages[DEFAULT_THEME],
        icon: defaultIcon
    },
    [DARK_THEME]: {
        blocksMediaFolder: 'blocks-media/default',
        colors: mergeWithDefaults(darkModeBlockColors),
        extensions: darkModeExtensions,
        label: messages[DARK_THEME]
    },
    [HIGH_CONTRAST_THEME]: {
        blocksMediaFolder: 'blocks-media/high-contrast',
        colors: mergeWithDefaults(highContrastBlockColors),
        extensions: highContrastExtensions,
        label: messages[HIGH_CONTRAST_THEME],
        icon: highContrastIcon
    }
};

const getColorsForTheme = theme => {
    const themeInfo = themeMap[theme];

    if (!themeInfo) {
        throw new Error(`Undefined theme ${theme}`);
    }

    return themeInfo.colors;
};

export {
    DEFAULT_THEME,
    DARK_THEME,
    HIGH_CONTRAST_THEME,
    NEON_THEME,
    defaultColors,
    getColorsForTheme,
    themeMap
};
