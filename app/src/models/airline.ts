import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Sequelize} from 'sequelize';
import {
  DataTypes,
  Model
} from 'sequelize';

export class Airline extends Model<
  InferAttributes<Airline>,
  InferCreationAttributes<Airline>
> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare code: string;
  declare slug: CreationOptional<string>;
  declare country: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare flights?: unknown[];

  static initModel(sequelize: Sequelize): void {
    Airline.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        name: {
          type: DataTypes.STRING(120),
          allowNull: false,
          validate: { notEmpty: true, len: [2, 120] },
        },
        code: {
          type: DataTypes.STRING(3),
          allowNull: false,
          unique: true,
          validate: { isUppercase: true, len: [2, 3] },
        },
        slug: {
          type: DataTypes.STRING(140),
          allowNull: false,
          unique: true,
        },
        country: {
          type: DataTypes.STRING(80),
          allowNull: false,
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        tableName: 'airlines',
        hooks: {
          beforeValidate(airline) {
            if (airline.name && !airline.slug) {
              airline.slug = airline.name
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
