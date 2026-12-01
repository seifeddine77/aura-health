export const Platform = {
  OS: 'web',
  select: <T,>(obj: { web?: T; android?: T; ios?: T; default?: T }): T | undefined =>
    obj.web ?? obj.default,
};

export const I18nManager = {
  isRTL: false,
  allowRTL: jest.fn(),
  forceRTL: jest.fn(),
};
