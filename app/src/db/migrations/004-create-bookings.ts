import type { Migration } from './index.js';
import { DataTypes } from 'sequelize';
import type { QueryInterface } from 'sequelize';

export const migration: Migration = {
  name: '004-create-bookings',
  async up(qi: QueryInterface): Promise<void> {
    await qi.createTable('bookings', {
      id: { type: DataTypes.UUID, primaryKey: true },
      bookingRef: { type: DataTypes.STRING(24), allowNull: false, unique: true },
      userId: { type: DataTypes.UUID, allowNull: false },
      flightId: { type: DataTypes.UUID, allowNull: false },
      passengerName: { type: DataTypes.STRING(120), allowNull: false },
      seats: { type: DataTypes.INTEGER, allowNull: false },
      seatClass: { type: DataTypes.ENUM('economy', 'business'), allowNull: false },
      status: { type: DataTypes.ENUM('confirmed', 'cancelled'), allowNull: false },
      totalPriceCents: { type: DataTypes.INTEGER, allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
    });
    await qi.addIndex('bookings', ['flightId']);
    await qi.addIndex('bookings', ['userId']);
    await qi.addIndex('bookings', ['status']);
  },

  async down(qi: QueryInterface): Promise<void> {
    await qi.dropTable('bookings');
  },
};
