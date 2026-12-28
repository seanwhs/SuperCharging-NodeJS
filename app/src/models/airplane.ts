import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Sequelize} from 'sequelize';
import {
  DataTypes,
  Model
} from 'sequelize';

export class Airplane extends Model<
  InferAttributes<Airplane>,
  InferCreationAttributes<Airplane>
> {
  declare id: CreationOptional<string>;
  declare modelNumber: string;
  declare slug: CreationOptional<string>;
  declare capacity: number;
  declare rangeKm: number;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare flights?: unknown[];

  static initModel(sequelize: Sequelize): void {
    Airplane.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        modelNumber: {
          type: DataTypes.STRING(60),
          allowNull: false,
          unique: true,
          validate: { notEmpty: true },
        },
        slug: {
          type: DataTypes.STRING(80),
          allowNull: false,
          unique: true,
        },
        capacity: {
          type: DataTypes.INTEGER,
          allowNull: false,
          validate: { min: 1, max: 900 },
        },
        rangeKm: {
          type: DataTypes.INTEGER,
          allowNull: false,
          defaultValue: 5000,
          validate: { min: 100 },
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        tableName: 'airplanes',
        hooks: {
          beforeValidate(airplane) {
            if (airplane.modelNumber && !airplane.slug) {
              airplane.slug = airplane.modelNumber
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
            }
          },
        },
      },
    );
  }
}
