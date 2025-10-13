"""
Email service for sending welcome emails and notifications
"""
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
import logging
from concurrent.futures import ThreadPoolExecutor
import asyncio

logger = logging.getLogger(__name__)

# Email configuration from environment
SMTP_HOST = os.environ.get('SMTP_HOST', 'mail.ristoacademy.it')
SMTP_PORT = int(os.environ.get('SMTP_PORT', 465))
SMTP_USER = os.environ.get('SMTP_USER', 'info@ristoacademy.it')
SMTP_PASSWORD = os.environ.get('SMTP_PASSWORD')
SMTP_FROM_EMAIL = os.environ.get('SMTP_FROM_EMAIL', 'info@ristoacademy.it')
SMTP_FROM_NAME = os.environ.get('SMTP_FROM_NAME', 'FoodCost Pro')

# Thread pool for sending emails
executor = ThreadPoolExecutor(max_workers=3)


def create_welcome_email_html(name: str, email: str, password: str) -> str:
    """Create HTML template for welcome email"""
    return f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            body {{
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.6;
                color: #333;
                margin: 0;
                padding: 0;
                background-color: #f5f5f5;
            }}
            .container {{
                max-width: 600px;
                margin: 20px auto;
                background: #ffffff;
                border-radius: 10px;
                overflow: hidden;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }}
            .header {{
                background: linear-gradient(135deg, #ea580c 0%, #fb923c 100%);
                color: white;
                padding: 40px 30px;
                text-align: center;
            }}
            .header h1 {{
                margin: 0;
                font-size: 28px;
                font-weight: 600;
            }}
            .content {{
                padding: 40px 30px;
            }}
            .welcome-text {{
                font-size: 18px;
                color: #1f2937;
                margin-bottom: 20px;
            }}
            .credentials-box {{
                background: #fef3c7;
                border-left: 4px solid #f59e0b;
                padding: 20px;
                margin: 25px 0;
                border-radius: 5px;
            }}
            .credentials-box h3 {{
                margin: 0 0 15px 0;
                color: #92400e;
                font-size: 16px;
            }}
            .credential-item {{
                margin: 10px 0;
                padding: 10px;
                background: white;
                border-radius: 4px;
            }}
            .credential-item strong {{
                color: #ea580c;
                display: inline-block;
                width: 120px;
            }}
            .credential-item span {{
                color: #1f2937;
                font-family: 'Courier New', monospace;
                font-weight: 600;
            }}
            .security-notice {{
                background: #dbeafe;
                border-left: 4px solid #3b82f6;
                padding: 15px;
                margin: 25px 0;
                border-radius: 5px;
                font-size: 14px;
                color: #1e40af;
            }}
            .cta-button {{
                display: inline-block;
                background: #ea580c;
                color: white;
                text-decoration: none;
                padding: 15px 40px;
                border-radius: 8px;
                font-weight: 600;
                margin: 20px 0;
                text-align: center;
            }}
            .cta-button:hover {{
                background: #c2410c;
            }}
            .features {{
                margin: 30px 0;
            }}
            .feature-item {{
                display: flex;
                align-items: start;
                margin: 15px 0;
            }}
            .feature-icon {{
                background: #fed7aa;
                color: #ea580c;
                width: 40px;
                height: 40px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                margin-right: 15px;
                flex-shrink: 0;
                font-size: 20px;
            }}
            .footer {{
                background: #f9fafb;
                padding: 30px;
                text-align: center;
                color: #6b7280;
                font-size: 14px;
                border-top: 1px solid #e5e7eb;
            }}
            .footer a {{
                color: #ea580c;
                text-decoration: none;
            }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🎉 Benvenuto su FoodCost Pro!</h1>
            </div>
            
            <div class="content">
                <p class="welcome-text">
                    Ciao <strong>{name}</strong>,
                </p>
                
                <p>
                    Grazie per esserti registrato su <strong>FoodCost Pro</strong>, la piattaforma completa 
                    per calcolare il food cost delle tue ricette, gestire i menu e tenere sotto controllo 
                    i margini di profitto del tuo ristorante.
                </p>
                
                <div class="credentials-box">
                    <h3>🔐 Le Tue Credenziali di Accesso</h3>
                    <div class="credential-item">
                        <strong>Email:</strong>
                        <span>{email}</span>
                    </div>
                    <div class="credential-item">
                        <strong>Password:</strong>
                        <span>{password}</span>
                    </div>
                </div>
                
                <div class="security-notice">
                    <strong>⚠️ Nota di Sicurezza:</strong> Ti consigliamo di conservare queste credenziali 
                    in un luogo sicuro. Puoi modificare la tua password in qualsiasi momento dal tuo profilo.
                </div>
                
                <div style="text-align: center;">
                    <a href="https://your-domain.com" class="cta-button">
                        Accedi Ora →
                    </a>
                </div>
                
                <div class="features">
                    <h3 style="color: #1f2937; margin-bottom: 20px;">Cosa puoi fare con FoodCost Pro:</h3>
                    
                    <div class="feature-item">
                        <div class="feature-icon">📦</div>
                        <div>
                            <strong>Gestire Ingredienti</strong><br>
                            <span style="color: #6b7280; font-size: 14px;">
                                Crea e gestisci il tuo inventario completo con prezzi e fornitori
                            </span>
                        </div>
                    </div>
                    
                    <div class="feature-item">
                        <div class="feature-icon">📖</div>
                        <div>
                            <strong>Creare Ricette</strong><br>
                            <span style="color: #6b7280; font-size: 14px;">
                                Calcola automaticamente il costo di ogni ricetta e i margini
                            </span>
                        </div>
                    </div>
                    
                    <div class="feature-item">
                        <div class="feature-icon">🍽️</div>
                        <div>
                            <strong>Comporre Menu</strong><br>
                            <span style="color: #6b7280; font-size: 14px;">
                                Organizza le tue ricette in menu completi
                            </span>
                        </div>
                    </div>
                    
                    <div class="feature-item">
                        <div class="feature-icon">📊</div>
                        <div>
                            <strong>Analizzare Vendite</strong><br>
                            <span style="color: #6b7280; font-size: 14px;">
                                Monitora costi, ricavi e margini di profitto
                            </span>
                        </div>
                    </div>
                </div>
                
                <p style="margin-top: 30px; color: #6b7280;">
                    Se hai domande o hai bisogno di assistenza, non esitare a contattarci.
                </p>
                
                <p style="color: #1f2937;">
                    Buon lavoro!<br>
                    <strong>Il Team di FoodCost Pro</strong>
                </p>
            </div>
            
            <div class="footer">
                <p>
                    Questa email è stata inviata a <strong>{email}</strong><br>
                    perché ti sei registrato su FoodCost Pro.
                </p>
                <p style="margin-top: 15px;">
                    © 2025 FoodCost Pro. Tutti i diritti riservati.
                </p>
            </div>
        </div>
    </body>
    </html>
    """


async def send_welcome_email(name: str, email: str, password: str) -> bool:
    """
    Send welcome email with credentials to new user
    
    Args:
        name: User's name
        email: User's email address
        password: User's password (plain text)
    
    Returns:
        bool: True if email sent successfully, False otherwise
    """
    try:
        # Create message
        message = MIMEMultipart('alternative')
        message['Subject'] = f'Benvenuto su FoodCost Pro - Le Tue Credenziali'
        message['From'] = f'{SMTP_FROM_NAME} <{SMTP_FROM_EMAIL}>'
        message['To'] = email
        
        # Create HTML content
        html_content = create_welcome_email_html(name, email, password)
        
        # Create plain text version
        text_content = f"""
Benvenuto su FoodCost Pro!

Ciao {name},

Grazie per esserti registrato su FoodCost Pro!

Le Tue Credenziali di Accesso:
--------------------------------
Email: {email}
Password: {password}

Ti consigliamo di conservare queste credenziali in un luogo sicuro.

Cosa puoi fare con FoodCost Pro:
- Gestire il tuo inventario ingredienti
- Creare e calcolare il costo delle ricette
- Comporre menu completi
- Analizzare vendite e margini

Accedi ora: https://your-domain.com

Buon lavoro!
Il Team di FoodCost Pro

---
© 2025 FoodCost Pro. Tutti i diritti riservati.
        """
        
        # Attach both versions
        part1 = MIMEText(text_content, 'plain')
        part2 = MIMEText(html_content, 'html')
        message.attach(part1)
        message.attach(part2)
        
        # Send email
        await aiosmtplib.send(
            message,
            hostname=SMTP_HOST,
            port=SMTP_PORT,
            username=SMTP_USER,
            password=SMTP_PASSWORD,
            use_tls=True,
            start_tls=False  # Port 465 uses implicit TLS
        )
        
        logger.info(f"Welcome email sent successfully to {email}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send welcome email to {email}: {str(e)}")
        return False


async def send_test_email(to_email: str) -> bool:
    """
    Send a test email to verify SMTP configuration
    
    Args:
        to_email: Recipient email address
    
    Returns:
        bool: True if email sent successfully, False otherwise
    """
    try:
        logger.info(f"Attempting to send test email to {to_email}")
        logger.info(f"SMTP Config - Host: {SMTP_HOST}, Port: {SMTP_PORT}, User: {SMTP_USER}")
        
        message = MIMEMultipart()
        message['Subject'] = 'Test Email - FoodCost Pro'
        message['From'] = f'{SMTP_FROM_NAME} <{SMTP_FROM_EMAIL}>'
        message['To'] = to_email
        
        body = MIMEText('Questo è un messaggio di test. La configurazione SMTP funziona correttamente!', 'plain')
        message.attach(body)
        
        # Try with explicit SSL/TLS settings
        await aiosmtplib.send(
            message,
            hostname=SMTP_HOST,
            port=SMTP_PORT,
            username=SMTP_USER,
            password=SMTP_PASSWORD,
            use_tls=True,
            start_tls=False,  # Port 465 uses implicit TLS
            timeout=30
        )
        
        logger.info(f"Test email sent successfully to {to_email}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send test email to {to_email}: {str(e)}")
        logger.exception("Full traceback:")
        
        # Try alternative configuration with port 587 and STARTTLS
        try:
            logger.info("Trying alternative configuration with port 587 and STARTTLS")
            await aiosmtplib.send(
                message,
                hostname=SMTP_HOST,
                port=587,
                username=SMTP_USER,
                password=SMTP_PASSWORD,
                use_tls=False,
                start_tls=True,  # Port 587 uses STARTTLS
                timeout=30
            )
            logger.info(f"Test email sent successfully with alternative config to {to_email}")
            return True
        except Exception as e2:
            logger.error(f"Alternative configuration also failed: {str(e2)}")
            return False
