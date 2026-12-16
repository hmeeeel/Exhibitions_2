import { Badge } from '@mantine/core';
import { NavLink } from 'react-router';
import classes from './SectionTabs.module.css';

const CIRCLE_BADGE_MAX = 9;

export function SectionTabs({ tabs, label }) {
  return (
    <nav aria-label={label} className={classes.tabs}>
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end className={classes.tab}>
          {tab.label}
          {Boolean(tab.count) && (
            <Badge size="sm" circle={(tab.count ?? 0) <= CIRCLE_BADGE_MAX} ml={6}>
              {tab.count}
            </Badge>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
