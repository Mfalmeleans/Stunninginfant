import * as migration_20270101_002700 from './20270101_002700';
import * as migration_20270101_002739 from './20270101_002739';

export const migrations = [
  {
    up: migration_20270101_002700.up,
    down: migration_20270101_002700.down,
    name: '20270101_002700',
  },
  {
    up: migration_20270101_002739.up,
    down: migration_20270101_002739.down,
    name: '20270101_002739'
  },
];
