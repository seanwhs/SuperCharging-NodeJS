import type { Sequelize } from 'sequelize';
import { Airline } from './airline.js';
import { Airport } from './airport.js';
import { Airplane } from './airplane.js';
import { Flight } from './flight.js';
import { User } from './user.js';
import { Booking } from './booking.js';

export interface AeroDeskModels {
  /** The shared Sequelize instance, so routes can open transactions. */
  sequelize: Sequelize;
  Airline: typeof Airline;
  Airport: typeof Airport;
  Airplane: typeof Airplane;
  Flight: typeof Flight;
  User: typeof User;
  Booking: typeof Booking;
}

/**
 * Initialize every model against one Sequelize instance and wire the
 * associations. Because a Flight has TWO references to Airport (departure
 * and arrival), both belongsTo associations need distinct aliases — this is
 * the single most common Sequelize association mistake, and the reason
 * `include` queries would otherwise return the wrong join.
 */
export function initModels(sequelize: Sequelize): AeroDeskModels {
  Airline.initModel(sequelize);
  Airport.initModel(sequelize);
  Airplane.initModel(sequelize);
  Flight.initModel(sequelize);
  User.initModel(sequelize);
  Booking.initModel(sequelize);

  Airline.hasMany(Flight, { foreignKey: 'airlineId', as: 'flights' });
  Flight.belongsTo(Airline, { foreignKey: 'airlineId', as: 'airline' });

  Airport.hasMany(Flight, { foreignKey: 'departureAirportId', as: 'departures' });
  Airport.hasMany(Flight, { foreignKey: 'arrivalAirportId', as: 'arrivals' });
  Flight.belongsTo(Airport, { foreignKey: 'departureAirportId', as: 'departureAirport' });
  Flight.belongsTo(Airport, { foreignKey: 'arrivalAirportId', as: 'arrivalAirport' });

  Airplane.hasMany(Flight, { foreignKey: 'airplaneId', as: 'flights' });
  Flight.belongsTo(Airplane, { foreignKey: 'airplaneId', as: 'airplane' });

  User.hasMany(Booking, { foreignKey: 'userId', as: 'bookings' });
  Booking.belongsTo(User, { foreignKey: 'userId', as: 'user' });

  Flight.hasMany(Booking, { foreignKey: 'flightId', as: 'bookings' });
  Booking.belongsTo(Flight, { foreignKey: 'flightId', as: 'flight' });

  return { sequelize, Airline, Airport, Airplane, Flight, User, Booking };
}

export { Airline } from './airline.js';
export { Airport } from './airport.js';
export { Airplane } from './airplane.js';
export { Flight } from './flight.js';
export { User } from './user.js';
export { Booking, SEAT_CLASS_MULTIPLIER } from './booking.js';
export type { SeatClass, BookingStatus } from './booking.js';
export type { FlightStatus } from './flight.js';
