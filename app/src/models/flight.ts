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
import type { Airline } from './airline.js';
import type { Airport } from './airport.js';
import type { Airplane } from './airplane.js';
import type { Booking } from './booking.js';

export type FlightStatus = 'scheduled' | 'boarding' | 'departed' | 'landed' | 'cancelled';

export class Flight extends Model<
  InferAttributes<Flight>,
  InferCreationAttributes<Flight>
> {
  declare id: CreationOptional<string>;
  declare flightNumber: string;
  declare airlineId: string;
  declare departureAirportId: string;
  declare arrivalAirportId: string;
  declare airplaneId: string;
  declare departureTime: Date;
  declare arrivalTime: Date;
  declare priceCents: number;
  declare status: CreationOptional<FlightStatus>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  // Populated through associations (never stored as columns).
  declare airline?: NonAttribute<Airline>;
  declare departureAirport?: NonAttribute<Airport>;
  declare arrivalAirport?: NonAttribute<Airport>;
  declare airplane?: NonAttribute<Airplane>;
  declare bookings?: NonAttribute<Booking[]>;

  static initModel(sequelize: Sequelize): void {
    Flight.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        flightNumber: {
          type: DataTypes.STRING(10),
          allowNull: false,
          unique: true,
          validate: { is: /^[A-Z]{2,3}\d{1,4}$/ },
        },
        airlineId: { type: DataTypes.UUID, allowNull: false },
        departureAirportId: { type: DataTypes.UUID, allowNull: false },
        arrivalAirportId: { type: DataTypes.UUID, allowNull: false },
        airplaneId: { type: DataTypes.UUID, allowNull: false },
        departureTime: { type: DataTypes.DATE, allowNull: false },
        arrivalTime: { type: DataTypes.DATE, allowNull: false },
        priceCents: {
          type: DataTypes.INTEGER,
          allowNull: false,
          validate: { min: 1000 },
        },
        status: {
          type: DataTypes.ENUM('scheduled', 'boarding', 'departed', 'landed', 'cancelled'),
          allowNull: false,
          defaultValue: 'scheduled',
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        tableName: 'flights',
        indexes: [
          { fields: ['departureTime'] },
          { fields: ['airlineId'] },
        ],
        validate: {
          arrivalAfterDeparture(): void {
            if (this.departureTime && this.arrivalTime && this.arrivalTime <= this.departureTime) {
              throw new Error('arrivalTime must be after departureTime');
            }
          },
        },
      },
    );
  }
}
