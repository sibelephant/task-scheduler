import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import * as Joi from 'joi';

@Module({
    imports: [
        NestConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env',
            validationSchema: Joi.object({
                PORT: Joi.number().default(3000),
                NODE_ENV: Joi.string()
                    .valid('development', 'production', 'test')
                    .default('development'),

                // Database
                DATABASE_HOST: Joi.string().required(),
                DATABASE_PORT: Joi.number().default(5432),
                DATABASE_NAME: Joi.string().required(),
                DATABASE_USER: Joi.string().required(),
                DATABASE_PASSWORD: Joi.string().required(),

                // Redis
                REDIS_HOST: Joi.string().default('localhost'),
                REDIS_PORT: Joi.number().default(6379),
                REDIS_PASSWORD: Joi.string().allow('').default(''),

                // SendGrid
                SENDGRID_API_KEY: Joi.string().required(),
                SENDGRID_FROM_EMAIL: Joi.string().email().required(),

                // Twilio
                TWILIO_ACCOUNT_SID: Joi.string().required(),
                TWILIO_AUTH_TOKEN: Joi.string().required(),
                TWILIO_PHONE_NUMBER: Joi.string().required(),

                // Firebase
                FIREBASE_PROJECT_ID: Joi.string().allow('').default(''),
                FIREBASE_PRIVATE_KEY: Joi.string().allow('').default(''),
                FIREBASE_CLIENT_EMAIL: Joi.string().allow('').default(''),
            }),
        }),
    ],
    exports: [NestConfigModule],
})
export class ConfigModule { }
