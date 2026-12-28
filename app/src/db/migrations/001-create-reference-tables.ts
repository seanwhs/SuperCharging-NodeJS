import type { Migration } from './index.js';
import { DataTypes } from 'sequelize';
import type { QueryInterface } from 'sequelize';

export const migration: Migration = {
  name: '001-create-reference-tables',
  async up(qi: QueryInterface): Promise<void> {
    await qi.createTable('airlines', {
      id: { type: DataTypes.UUID, primaryKey: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      code: { type: DataTypes.STRING(3), allowNull: false, unique: true },
      slug: { type: DataTypes.STRING(140), allowNull: false, unique: true },
      country: { type: DataTypes.STRING(80), allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
    });

    await qi.createTable('airports', {
      id: { type: DataTypes.UUID, primaryKey: true },
      code: { type: DataTypes.STRING(3), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(160), allowNull: false },
      city: { type: DataTypes.STRING(120), allowNull: false },
      country: { type: DataTypes.STRING(80), allowNull: false },
      timezone: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'UTC' },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
    });

    await qi.createTable('airplanes', {
      id: { type: DataTypes.UUID, primaryKey: true },
      modelNumber: { type: DataTypes.STRING(60), allowNull: false, unique: true },
      slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      capacity: { type: DataTypes.INTEGER, allowNull: false },
      rangeKm: { type: DataTypes.INTEGER, allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
    });
  },

  async down(qi: QueryInterface): Promise<void> {
    await qi.dropTable('airplanes');
    await qi.dropTable('airports');
    await qi.dropTable('airlines');
  },
};
