import React from 'react';
import FormControl from '@mui/material/FormControl';
import { createTheme, styled } from '@mui/material/styles';

const BaseTextFieldRoot = styled(FormControl, {
  name: 'MuiTextField',
  slot: 'Root',
})({});

const CleanTextFieldRoot = React.forwardRef(function CleanTextFieldRoot(
  {
    InputProps: _InputProps,
    inputProps: _inputProps,
    InputLabelProps: _InputLabelProps,
    SelectProps: _SelectProps,
    SelectDisplayProps: _SelectDisplayProps,
    FormHelperTextProps: _FormHelperTextProps,
    ownerState: _ownerState,
    ...rest
  },
  ref
) {
  return React.createElement(BaseTextFieldRoot, { ref, ...rest });
});

const CleanCheckboxSpan = React.forwardRef(function CleanCheckboxSpan(
  { inputProps: _inputProps, ...rest },
  ref
) {
  return React.createElement('span', { ref, ...rest });
});

export const vintageTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1b3b2b', // Deep botanical forest green
      dark: '#032517',
      light: '#456553',
      contrastText: '#fcf9f4',
    },
    secondary: {
      main: '#c29b38', // Antique brass / gold
      dark: '#775a00',
      light: '#fed269',
      contrastText: '#1c1c19',
    },
    background: {
      default: '#fcf9f4', // Warm parchment
      paper: '#ffffff',
    },
    text: {
      primary: '#1c1c19', // Charcoal ink
      secondary: '#424843',
    },
    divider: 'rgba(3, 37, 23, 0.15)',
    action: {
      hover: 'rgba(27, 59, 43, 0.04)',
      selected: 'rgba(27, 59, 43, 0.08)',
    },
  },
  typography: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    h1: { fontFamily: "'EB Garamond', Georgia, serif", fontWeight: 600 },
    h2: { fontFamily: "'EB Garamond', Georgia, serif", fontWeight: 600 },
    h3: { fontFamily: "'EB Garamond', Georgia, serif", fontWeight: 600 },
    h4: { fontFamily: "'EB Garamond', Georgia, serif", fontWeight: 600 },
    h5: { fontFamily: "'EB Garamond', Georgia, serif", fontWeight: 600 },
    h6: { fontFamily: "'EB Garamond', Georgia, serif", fontWeight: 600 },
    subtitle1: { fontFamily: "'Inter', sans-serif", fontWeight: 500 },
    subtitle2: { fontFamily: "'Inter', sans-serif", fontWeight: 600, letterSpacing: '0.05em' },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.02em' },
  },
  shape: {
    borderRadius: 4,
  },
  components: {
    MuiTextField: {
      defaultProps: {
        slots: {
          root: CleanTextFieldRoot,
        },
      },
    },
    MuiCheckbox: {
      defaultProps: {
        component: CleanCheckboxSpan,
      },
      styleOverrides: {
        root: {
          '@media (max-width: 600px), (pointer: coarse)': {
            minWidth: 48,
            minHeight: 48,
          },
        },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        input: {
          '@media (max-width: 600px), (pointer: coarse)': {
            fontSize: '1rem',
          },
        },
        inputSizeSmall: {
          '@media (max-width: 600px), (pointer: coarse)': {
            paddingTop: 12,
            paddingBottom: 12,
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          '@media (max-width: 600px), (pointer: coarse)': {
            '&:not(.MuiInputBase-multiline)': {
              minHeight: 48,
            },
          },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        sizeSmall: {
          '@media (max-width: 600px), (pointer: coarse)': {
            '&:not(.MuiInputLabel-shrink)': {
              transform: 'translate(14px, 12px) scale(1)',
            },
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        select: {
          '@media (max-width: 600px), (pointer: coarse)': {
            fontSize: '1rem',
            minHeight: '48px',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            paddingTop: 12,
            paddingBottom: 12,
          },
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          '@media (max-width: 600px), (pointer: coarse)': {
            minHeight: 48,
          },
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          '@media (max-width: 600px), (pointer: coarse)': {
            minHeight: 48,
            minWidth: 48,
          },
        },
      },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: {
          '&:focus-visible': {
            outline: '2px solid #1b3b2b',
            outlineOffset: 2,
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#1b3b2b',
          color: '#fcf9f4',
          boxShadow: '0 2px 8px rgba(3, 37, 23, 0.15)',
          borderBottom: '1px solid rgba(194, 155, 56, 0.3)',
          '& .MuiButtonBase-root:focus-visible': {
            outline: '2px solid #fed269',
            outlineOffset: 2,
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          boxShadow: 'none',
          border: '1px solid rgba(3, 37, 23, 0.12)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          border: '1px solid rgba(3, 37, 23, 0.15)',
          borderRadius: 4,
          boxShadow: 'none',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 3,
          padding: '8px 16px',
          minHeight: 36,
          '@media (max-width: 600px), (pointer: coarse)': {
            minHeight: 48,
          },
          '&:focus-visible': {
            outline: '2px solid #1b3b2b',
            outlineOffset: 2,
          },
        },
        sizeSmall: {
          minHeight: 36,
          '@media (max-width: 600px), (pointer: coarse)': {
            minHeight: 48,
            padding: '8px 14px',
          },
        },
        containedPrimary: {
          backgroundColor: '#1b3b2b',
          '&:hover': {
            backgroundColor: '#032517',
          },
        },
        outlinedPrimary: {
          borderColor: '#1b3b2b',
          color: '#1b3b2b',
          '&:hover': {
            backgroundColor: 'rgba(27, 59, 43, 0.05)',
            borderColor: '#032517',
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          minWidth: 36,
          minHeight: 36,
          '@media (max-width: 600px), (pointer: coarse)': {
            minWidth: 48,
            minHeight: 48,
          },
          '&:focus-visible': {
            outline: '2px solid #1b3b2b',
            outlineOffset: 2,
          },
        },
        sizeSmall: {
          minWidth: 36,
          minHeight: 36,
          padding: 6,
          '@media (max-width: 600px), (pointer: coarse)': {
            minWidth: 48,
            minHeight: 48,
            padding: 10,
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 700,
          backgroundColor: '#f6f3ee',
          color: '#1c1c19',
          borderBottom: '2px solid rgba(3, 37, 23, 0.2)',
          letterSpacing: '0.03em',
        },
        root: {
          borderBottom: '1px solid rgba(3, 37, 23, 0.08)',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 3,
          '&:focus-visible': {
            outline: '2px solid #1b3b2b',
            outlineOffset: 2,
          },
        },
      },
    },
  },
});
