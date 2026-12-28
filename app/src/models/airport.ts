import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Sequelize} from 'sequelize';
import {
  DataTypes,
  Model
} from 'sequelize';

export class Airport extends Model<
  InferAttributes<Airport>,
  InferCreationAttributes<Airport>
> {
  declare id: CreationOptional<string>;
  declare code: string;
  declare name: string;
  declare city: string;
  declare country: string;
  declare timezone: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare departures?: unknown[];
  declare arrivals?: unknown[];

  static initModel(sequelize: Sequelize): void {
    Airport.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        code: {
          type: DataTypes.STRING(3),
          allowNull: false,
          unique: true,
          validate: { is: /^[A-Z]{3}$/, notEmpty: true },
        },
        name: {
          type: DataTypes.STRING(160),
          allowNull: false,
          validate: { notEmpty: true },
        },
        city: {
          type: DataTypes.STRING(120),
          allowNull: false,
        },
        country: {
          type: DataTypes.STRING(80),
          allowNull: false,
        },
        timezone: {
          type: DataTypes.STRING(64),
          allowNull: false,
          defaultValue: 'UTC',
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'airports' },
    );
  }
}
