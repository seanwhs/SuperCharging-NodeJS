import type { Migration } from './index.js';
import { DataTypes } from 'sequelize';
import type { QueryInterface } from 'sequelize';

export const migration: Migration = {
  name: '003-create-users',
  async up(qi: QueryInterface): Promise<void> {
    await qi.createTable('users', {
      id: { type: DataTypes.UUID, primaryKey: true },
      email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
      passwordHash: { type: DataTypes.STRING(60), allowNull: false },
      firstName: { type: DataTypes.STRING(80), allowNull: false },
      lastName: { type: DataTypes.STRING(80), allowNull: false },
      role: { type: DataTypes.ENUM('customer', 'admin'), allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
    });
    await qi.addIndex('users', ['email'], { unique: true, name: 'users_email_unique_idx' });
  },

  async down(qi: QueryInterface): Promise<void> {
    await qi.dropTable('users');
  },
};
