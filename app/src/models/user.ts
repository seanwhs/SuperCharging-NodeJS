import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Sequelize} from 'sequelize';
import {
  DataTypes,
  Model
} from 'sequelize';
import type { UserRole } from '../lib/tokens.js';

export class User extends Model<
  InferAttributes<User>,
  InferCreationAttributes<User>
> {
  declare id: CreationOptional<string>;
  declare email: string;
  declare passwordHash: string;
  declare firstName: string;
  declare lastName: string;
  declare role: CreationOptional<UserRole>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare bookings?: unknown[];

  /** Never leak password hashes to clients. */
  toPublicJSON(): {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    createdAt: Date;
  } {
    return {
      id: this.id,
      email: this.email,
      firstName: this.firstName,
      lastName: this.lastName,
      role: this.role,
      createdAt: this.createdAt,
    };
  }

  static initModel(sequelize: Sequelize): void {
    User.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        email: {
          type: DataTypes.STRING(254),
          allowNull: false,
          unique: true,
          validate: { isEmail: true },
        },
        passwordHash: {
          type: DataTypes.STRING(60),
          allowNull: false,
        },
        firstName: {
          type: DataTypes.STRING(80),
          allowNull: false,
          validate: { len: [1, 80] },
        },
        lastName: {
          type: DataTypes.STRING(80),
          allowNull: false,
          validate: { len: [1, 80] },
        },
        role: {
          type: DataTypes.ENUM('customer', 'admin'),
          allowNull: false,
          defaultValue: 'customer',
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        tableName: 'users',
        indexes: [{ fields: ['email'], unique: true }],
      },
    );
  }
}
