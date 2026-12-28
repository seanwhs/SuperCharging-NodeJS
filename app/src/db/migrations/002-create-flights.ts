import type { Migration } from './index.js';
import { DataTypes } from 'sequelize';
import type { QueryInterface } from 'sequelize';

export const migration: Migration = {
  name: '002-create-flights',
  async up(qi: QueryInterface): Promise<void> {
    await qi.createTable('flights', {
      id: { type: DataTypes.UUID, primaryKey: true },
      flightNumber: { type: DataTypes.STRING(10), allowNull: false, unique: true },
      airlineId: { type: DataTypes.UUID, allowNull: false },
      departureAirportId: { type: DataTypes.UUID, allowNull: false },
      arrivalAirportId: { type: DataTypes.UUID, allowNull: false },
      airplaneId: { type: DataTypes.UUID, allowNull: false },
      departureTime: { type: DataTypes.DATE, allowNull: false },
      arrivalTime: { type: DataTypes.DATE, allowNull: false },
      priceCents: { type: DataTypes.INTEGER, allowNull: false },
      status: { type: DataTypes.ENUM('scheduled', 'boarding', 'departed', 'landed', 'cancelled'), allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
    });
    await qi.addIndex('flights', ['departureTime']);
    await qi.addIndex('flights', ['airlineId']);
  },

  async down(qi: QueryInterface): Promise<void> {
    await qi.dropTable('flights');
  },
};
