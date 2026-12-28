import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  NonAttribute,
  Sequelize} from 'sequelize';
import {
  DataTypes,
  Model
} from 'sequelize';
import type { Flight } from './flight.js';
import type { User } from './user.js';

export type SeatClass = 'economy' | 'business';
export type BookingStatus = 'confirmed' | 'cancelled';

/** Business-class seats cost 2.5x the economy price. */
export const SEAT_CLASS_MULTIPLIER: Record<SeatClass, number> = {
  economy: 1,
  business: 2.5,
};

export class Booking extends Model<
  InferAttributes<Booking>,
  InferCreationAttributes<Booking>
> {
  declare id: CreationOptional<string>;
  declare bookingRef: string;
  declare userId: string;
  declare flightId: string;
  declare passengerName: string;
  declare seats: CreationOptional<number>;
  declare seatClass: SeatClass;
  declare status: CreationOptional<BookingStatus>;
  declare totalPriceCents: number;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare flight?: NonAttribute<Flight>;
  declare user?: NonAttribute<User>;

  static initModel(sequelize: Sequelize): void {
    Booking.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        bookingRef: {
          type: DataTypes.STRING(24),
          allowNull: false,
          unique: true,
        },
        userId: { type: DataTypes.UUID, allowNull: false },
        flightId: { type: DataTypes.UUID, allowNull: false },
        passengerName: {
          type: DataTypes.STRING(120),
          allowNull: false,
          validate: { len: [2, 120] },
        },
        seats: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 1,
          validate: { min: 1, max: 6 },
        },
        seatClass: {
          type: DataTypes.ENUM('economy', 'business'),
          allowNull: false,
          defaultValue: 'economy',
        },
        status: {
          type: DataTypes.ENUM('confirmed', 'cancelled'),
          allowNull: false,
          defaultValue: 'confirmed',
        },
        totalPriceCents: {
          type: DataTypes.INTEGER,
          allowNull: false,
          validate: { min: 0 },
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        tableName: 'bookings',
        indexes: [
          { fields: ['flightId'] },
          { fields: ['userId'] },
          { fields: ['status'] },
        ],
      },
    );
  }
}
