import { Checkbox } from '@mantine/core';
import classes from './FilterCheckbox.module.css';

export function FilterCheckbox(props) {
  return <Checkbox {...props} className={classes.root} />;
}
