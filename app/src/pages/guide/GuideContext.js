// What every piece of guide text needs to make its words tappable.
import { createContext, useContext } from 'react';

/** { known(word):boolean, open(group), active: group|null } or null while the dictionary loads */
export const GuideContext = createContext(null);
export const useGuide = () => useContext(GuideContext);
