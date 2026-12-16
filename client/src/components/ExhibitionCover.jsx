import { COVER_PALETTES } from '@app/shared';
import { Box, Image } from '@mantine/core';
import { useState } from 'react';
import classes from './ExhibitionCover.module.css';

export function ExhibitionCover({ id, imageUrl, alt, ratio, radius = 'md' }) {
  const [failedUrl, setFailedUrl] = useState(null);

  if (imageUrl && imageUrl !== failedUrl) {
    return (
      <Box className={classes.frame} style={{ aspectRatio: ratio }} bdrs={radius}>
        <Image
          src={imageUrl}
          alt={alt}
          className={classes.image}
          loading="lazy"
          onError={() => setFailedUrl(imageUrl)}
        />
      </Box>
    );
  }
  const palette = COVER_PALETTES[id % COVER_PALETTES.length] ?? COVER_PALETTES[0];
  return (
    <Box
      className={classes.frame}
      style={{ aspectRatio: ratio, background: palette.background }}
      bdrs={radius}
      aria-hidden
    >
      <span className={classes.square} style={{ background: palette.square }} />
      <span className={classes.circle} style={{ background: palette.circle }} />
      <span className={classes.band} />
    </Box>
  );
}
